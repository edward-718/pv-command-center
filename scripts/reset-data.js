import { existsSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = join(process.cwd(), 'data');

if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
  console.log('已创建 data 目录');
} else {
  const files = readdirSync(dataDir).filter((f) => f.endsWith('.json'));
  if (files.length === 0) {
    console.log('data 目录中没有 JSON 文件需要清理');
  } else {
    files.forEach((file) => {
      unlinkSync(join(dataDir, file));
      console.log(`已删除: ${file}`);
    });
    console.log(`共清理 ${files.length} 个 JSON 文件`);
  }
}

console.log('数据已重置，下次启动时将使用初始种子数据');
