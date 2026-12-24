import { QuantizerCelebi, Score, argbFromRgb, hexFromArgb } from '@material/material-color-utilities';

// The colour that stands out in a picture, as "#RRGGBB", or null when it has none (a black and white logo). The picture
// stays on this device.
export async function colourOfPicture(blob) {
  const picture = await createImageBitmap(blob);
  const scale = Math.min(1, 96 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const pen = canvas.getContext('2d');
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 255) pixels.push(argbFromRgb(data[i], data[i + 1], data[i + 2]));
  const [best] = Score.score(QuantizerCelebi.quantize(pixels, 64), { desired: 1, fallbackColorARGB: 0 });
  return best ? hexFromArgb(best).toUpperCase() : null;
}
