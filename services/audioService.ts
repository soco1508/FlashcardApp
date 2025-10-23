/**
 * Converts raw PCM audio data (base64 encoded) into a playable WAV audio blob URL.
 * The browser cannot play raw PCM directly, so we need to wrap it in a WAV container.
 * @param base64Pcm The base64 encoded string of raw PCM audio data.
 * @param sampleRate The sample rate of the audio (default for Gemini TTS is 24000).
 * @param channels Number of audio channels (default is 1 for mono).
 * @param bitsPerSample Bits per sample (default is 16).
 * @returns A blob URL that can be used as a source for an <audio> element.
 */
export const createPcmWavUrl = (base64Pcm: string, sampleRate = 24000, channels = 1, bitsPerSample = 16): string => {
    // 1. Decode base64 to get the raw byte data
    const binaryString = atob(base64Pcm);
    const len = binaryString.length;
    const pcmData = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        pcmData[i] = binaryString.charCodeAt(i);
    }

    const dataSize = pcmData.byteLength;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // Helper to write a string to the DataView
    const writeString = (offset: number, str: string) => {
        for (let i = 0; i < str.length; i++) {
            view.setUint8(offset + i, str.charCodeAt(i));
        }
    };

    // RIFF chunk descriptor
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true); // chunkSize
    writeString(8, 'WAVE');

    // "fmt " sub-chunk
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true); // subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // audioFormat (1 for PCM)
    view.setUint16(22, channels, true); // numChannels
    view.setUint32(24, sampleRate, true); // sampleRate
    const byteRate = sampleRate * channels * (bitsPerSample / 8);
    view.setUint32(28, byteRate, true); // byteRate
    const blockAlign = channels * (bitsPerSample / 8);
    view.setUint16(32, blockAlign, true); // blockAlign
    view.setUint16(34, bitsPerSample, true); // bitsPerSample

    // "data" sub-chunk
    writeString(36, 'data');
    view.setUint32(40, dataSize, true); // subchunk2Size
    
    // Write PCM data after the header
    const pcmDataView = new Uint8Array(buffer, 44);
    pcmDataView.set(pcmData);
    
    const blob = new Blob([view], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
};
