const sharp = require('sharp');
const path = require('path');

const sourceImage = 'C:/Users/hikar/.gemini/antigravity/brain/3d4129ec-6e51-46ab-bd04-203f97542a4b/icon128_optimized_1768868184128.png';
const iconsDir = path.join(__dirname, '..', 'icons');

const sizes = [16, 48, 128];

async function resizeIcons() {
    for (const size of sizes) {
        const outputPath = path.join(iconsDir, `icon${size}.png`);
        await sharp(sourceImage)
            .resize(size, size, {
                fit: 'contain',
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .png({ quality: 90, compressionLevel: 9 })
            .toFile(outputPath);
        console.log(`Created icon${size}.png`);
    }
    console.log('All icons created successfully!');
}

resizeIcons().catch(console.error);
