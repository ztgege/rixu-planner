/**
 * Windows x64 打包脚本
 *
 * 背景：electron-builder 默认在 winCodeSign 中下载 rcedit，而该压缩包内含 macOS
 * 符号链接，在无「创建符号链接」权限的 Windows 上解压必然失败（exit code 2）。
 * 因此这里改为：
 *   1) electron-builder --dir 产出未打包目录（关闭 signAndEditExecutable）
 *   2) 用自带的 rcedit 写入图标 / 版本信息
 *   3) 基于 prepackaged 目录生成 NSIS 安装版与便携版
 */
const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
let outDir = process.env.PACK_OUT ? path.join(root, process.env.PACK_OUT) : path.join(root, 'release')
const ebCli = path.join(root, 'node_modules', 'electron-builder', 'out', 'cli', 'cli.js')
const viteCli = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
const rcedit = path.join(root, 'tools', 'bin', 'rcedit-x64.exe')

const env = {
  ...process.env,
  ELECTRON_BUILDER_BINARIES_MIRROR:
    process.env.ELECTRON_BUILDER_BINARIES_MIRROR || 'https://npmmirror.com/mirrors/electron-builder-binaries/'
}

const pkg = require('../package.json')
const exeName = `${pkg.productName}.exe`

function run(cmd, args, label) {
  console.log(`\n▶ ${label}`)
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', env })
  if (r.status !== 0) {
    console.error(`✗ ${label} 失败 (exit ${r.status})`)
    process.exit(r.status || 1)
  }
}

function clean(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
  } catch (e) {
    console.warn('清理输出目录失败（可忽略）：' + e.message)
  }
}

// 1. 前端构建
run(process.execPath, [viteCli, 'build'], '构建前端资源 (vite build)')

// 2. 清理并生成未打包目录（若被占用无法清理，则改用带时间戳的目录）
clean(outDir)
if (fs.existsSync(outDir)) {
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12)
  outDir = path.join(root, `release-${stamp}`)
  console.log('输出目录被占用，改用：' + outDir)
}
run(
  process.execPath,
  [ebCli, '--win', '--x64', '--dir', `-c.directories.output=${outDir}`, '-c.win.signAndEditExecutable=false'],
  '生成应用目录 (win-unpacked)'
)

// 3. 写入图标与版本信息
const exePath = path.join(outDir, 'win-unpacked', exeName)
if (!fs.existsSync(exePath)) {
  console.error('✗ 未找到 ' + exePath)
  process.exit(1)
}
run(
  rcedit,
  [
    exePath,
    '--set-icon',
    path.join(root, 'build', 'icon.ico'),
    '--set-file-version',
    `${pkg.version}.0`,
    '--set-product-version',
    pkg.version,
    '--set-version-string',
    'FileDescription',
    pkg.productName,
    '--set-version-string',
    'ProductName',
    pkg.productName,
    '--set-version-string',
    'CompanyName',
    pkg.author || 'Personal',
    '--set-version-string',
    'LegalCopyright',
    pkg.build.copyright
  ],
  '写入图标与版本信息'
)

// 4. 生成安装版 + 便携版
run(
  process.execPath,
  [
    ebCli,
    '--win',
    'nsis',
    'portable',
    '--x64',
    '--prepackaged',
    path.join(outDir, 'win-unpacked'),
    `-c.directories.output=${outDir}`,
    '-c.win.signAndEditExecutable=false'
  ],
  '生成 exe 安装包'
)

console.log('\n✓ 打包完成，输出目录：' + outDir)
