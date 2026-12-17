import { RawImage } from '@huggingface/transformers';
import { ShoePartModel } from '../lib/shoe-part-model';
const model = new ShoePartModel();
const channel = globalThis as unknown as {
  onmessage: ((event: MessageEvent) => void) | null;
  postMessage: (value: unknown) => void;
};
channel.onmessage = async ({ data: q }) => {
  const notice = (message: string) =>
    channel.postMessage({ id: q.id, progress: message });
  try {
    let result: unknown;
    if (q.action === 'init') {
      const url = URL.createObjectURL(q.file);
      try {
        let image = await RawImage.fromURL(url);
        const scale = Math.min(1, 1600 / image.width, 1600 / image.height);
        if (scale < 1)
          image = await image.resize(
            Math.round(image.width * scale),
            Math.round(image.height * scale),
          );
        await model.setImage(image, notice);
        result = model.size;
      } finally {
        URL.revokeObjectURL(url);
      }
    } else if (q.action === 'automatic') result = await model.automatic(notice);
    else if(q.action==='automatic-details')result=await model.automaticDetails(notice);
    else if (q.action === 'predict')
      result = await model.predict(q.points || [], q.box);
    else throw Error('未知部件操作');
    channel.postMessage({ id: q.id, result });
  } catch (e) {
    channel.postMessage({
      id: q.id,
      error: e instanceof Error ? e.message : '本机分区失败，原有选择仍保留',
    });
  }
};
