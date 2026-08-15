import { toBlob } from 'html-to-image';

export async function copyNodeAsImage(node: HTMLElement): Promise<void> {
  const blob = await toBlob(node, {
    backgroundColor: '#ffffff',
    pixelRatio: 2,
  });

  if (!blob) {
    throw new Error('生成题目图片失败');
  }

  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('当前浏览器不支持 Clipboard API，无法复制图片');
  }

  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': Promise.resolve(blob),
      }),
    ]);
  } catch {
    throw new Error('复制图片失败，可能是浏览器权限被拒绝');
  }
}
