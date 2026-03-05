import { Buffer } from 'node:buffer';
import { Lens } from '@rxliuli/chrome-lens-ocr';
const lens = new Lens();

const extractText = async (base64ImageData) => {
    try {
        const buf = Buffer.from(base64ImageData, 'base64');
        const r = await lens.scanByBuffer(buf);
        if (r && r.segments && r.segments.length > 0) {
            const imageText = r.segments[0].text;
            return imageText.replace(/\s+/g, '');
        } else {
            throw new Error('No text found in image');
        }
    } catch (err) {
        throw new Error(`Failed to extract text from image: ${err.message}`);
    }
};

export default extractText;