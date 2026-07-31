// GitHub 仓库上传脚本 - 通过 Git Data API 一次性提交所有文件
// 使用 api.github.com（国内可访问），绕过 github.com 被墙问题
import fs from 'fs';
import path from 'path';

const TOKEN = process.argv[2];
const OWNER = process.argv[3]; // Meltingwhite
const REPO = process.argv[4];  // qingxu-life
const SRC_DIR = process.argv[5]; // 源代码目录
const BRANCH = process.argv[6] || 'main';

const API = 'https://api.github.com';

function collectFiles(dir, base = dir) {
  const items = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      // 跳过 node_modules, dist, .git, unpackage
      if (['node_modules', 'dist', '.git', 'unpackage', '.cache', 'test-deploy'].includes(item.name)) continue;
      files.push(...collectFiles(fullPath, base));
    } else {
      const relPath = path.relative(base, fullPath).split(path.sep).join('/');
      files.push({ path: relPath, fullPath });
    }
  }
  return files;
}

async function ghFetch(urlPath, options = {}) {
  const url = urlPath.startsWith('http') ? urlPath : `${API}${urlPath}`;
  const resp = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...options.headers,
    },
  });
  const text = await resp.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  return { ok: resp.ok, status: resp.status, data, headers: resp.headers };
}

async function main() {
  console.log(`上传到 GitHub: ${OWNER}/${REPO} 分支 ${BRANCH}`);
  console.log(`源目录: ${SRC_DIR}`);

  // 1. 收集文件
  console.log('\n[1/5] 收集文件...');
  const files = collectFiles(SRC_DIR);
  console.log(`共 ${files.length} 个文件`);
  const totalSize = files.reduce((sum, f) => sum + fs.statSync(f.fullPath).size, 0);
  console.log(`总大小: ${(totalSize / 1024).toFixed(1)} KB`);

  // 2. 获取分支引用（若不存在则用默认分支）
  console.log('\n[2/5] 获取分支 SHA...');
  let parentSha = null;
  const refResp = await ghFetch(`/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`);
  if (refResp.ok) {
    parentSha = refResp.data.object.sha;
    console.log(`分支 ${BRANCH} SHA: ${parentSha}`);
  } else {
    console.log(`分支 ${BRANCH} 不存在，将创建新分支`);
    // 获取默认分支
    const repoResp = await ghFetch(`/repos/${OWNER}/${REPO}`);
    if (repoResp.ok) {
      const defaultBranch = repoResp.data.default_branch;
      console.log(`默认分支: ${defaultBranch}`);
      const defRefResp = await ghFetch(`/repos/${OWNER}/${REPO}/git/refs/heads/${defaultBranch}`);
      if (defRefResp.ok) {
        parentSha = defRefResp.data.object.sha;
        console.log(`默认分支 SHA: ${parentSha}`);
      }
    }
  }

  // 3. 获取父 commit 的 tree
  console.log('\n[3/5] 获取父 commit tree...');
  let parentTreeSha = null;
  if (parentSha) {
    const commitResp = await ghFetch(`/repos/${OWNER}/${REPO}/git/commits/${parentSha}`);
    if (commitResp.ok) {
      parentTreeSha = commitResp.data.tree.sha;
      console.log(`父 tree SHA: ${parentTreeSha}`);
    }
  }

  // 4. 创建 blobs 并构造 tree（分批，每批 20 个文件避免超时）
  console.log('\n[4/5] 创建 blobs 和 tree...');
  const BATCH = 20;
  let treeItems = [];
  for (let i = 0; i < files.length; i += BATCH) {
    const batch = files.slice(i, i + BATCH);
    const batchItems = await Promise.all(batch.map(async (f) => {
      const content = fs.readFileSync(f.fullPath);
      // 创建 blob
      const blobResp = await ghFetch(`/repos/${OWNER}/${REPO}/git/blobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: content.toString('base64'),
          encoding: 'base64',
        }),
      });
      if (!blobResp.ok) {
        throw new Error(`创建 blob 失败 ${f.path}: ${blobResp.status} ${JSON.stringify(blobResp.data).slice(0, 200)}`);
      }
      return {
        path: f.path,
        mode: '100644',
        type: 'blob',
        sha: blobResp.data.sha,
      };
    }));
    treeItems = treeItems.concat(batchItems);
    process.stdout.write(`  已上传 ${Math.min(i + BATCH, files.length)}/${files.length} 个文件\n`);
  }

  // 创建 tree
  const treeResp = await ghFetch(`/repos/${OWNER}/${REPO}/git/trees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base_tree: parentTreeSha,
      tree: treeItems,
    }),
  });
  if (!treeResp.ok) {
    console.error('创建 tree 失败:', treeResp.status, JSON.stringify(treeResp.data).slice(0, 500));
    process.exit(1);
  }
  const newTreeSha = treeResp.data.sha;
  console.log(`新 tree SHA: ${newTreeSha}`);

  // 5. 创建 commit 并更新 ref
  console.log('\n[5/5] 创建 commit...');
  const commitResp = await ghFetch(`/repos/${OWNER}/${REPO}/git/commits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'feat: 轻序生活 完整项目同步（UniApp + TypeScript）\n\n- 13 核心页面 + AI 悬浮助手\n- 8 大基础场景 + 3 闭环联动\n- 治愈系 UI，操作 ≤ 2 步\n- H5 在线版: https://qingxu-life.pages.dev',
      tree: newTreeSha,
      parents: parentSha ? [parentSha] : [],
    }),
  });
  if (!commitResp.ok) {
    console.error('创建 commit 失败:', commitResp.status, JSON.stringify(commitResp.data).slice(0, 500));
    process.exit(1);
  }
  const newCommitSha = commitResp.data.sha;
  console.log(`新 commit SHA: ${newCommitSha}`);

  // 更新或创建 ref
  const refUpdateResp = await ghFetch(`/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`, {
    method: parentSha ? 'PATCH' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sha: newCommitSha,
      ...(parentSha ? {} : { ref: `refs/heads/${BRANCH}` }),
    }),
  });
  if (!refUpdateResp.ok) {
    console.error('更新 ref 失败:', refUpdateResp.status, JSON.stringify(refUpdateResp.data).slice(0, 500));
    process.exit(1);
  }

  console.log('\n✓ 推送成功!');
  console.log(`仓库地址: https://github.com/${OWNER}/${REPO}`);
  console.log(`分支: ${BRANCH}`);
  console.log(`Commit: ${newCommitSha.slice(0, 7)}`);
  console.log(`文件数: ${files.length}`);
}

main().catch((e) => {
  console.error('失败:', e.message);
  console.error(e.stack);
  process.exit(1);
});
