/**
 * Screenshot Resizer for Chrome Web Store
 * Adds background and resizes screenshots to 1280x800
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const SCREENSHOTS_DIR = path.join(__dirname, '../screenshots');
const OUTPUT_DIR = path.join(__dirname, '../screenshots/resized');

// Chrome Web Store recommended size
const TARGET_WIDTH = 1280;
const TARGET_HEIGHT = 800;

// Background gradient colors (dark theme to match the extension)
const BACKGROUND_COLOR = { r: 15, g: 23, b: 42, alpha: 1 }; // Slate 900

const screenshots = [
    '1_popup_dark.png',
    '2_chatgpt_integration.png',
    '3_slash_command.png',
    '4_settings.png',
    '5_add_prompt.png'
];

async function resizeScreenshot(filename) {
    const inputPath = path.join(SCREENSHOTS_DIR, filename);
    const outputPath = path.join(OUTPUT_DIR, filename);

    if (!fs.existsSync(inputPath)) {
        console.log(`⚠️  Skipping ${filename} - file not found`);
        return;
    }

    try {
        // Get original image dimensions
        const metadata = await sharp(inputPath).metadata();
        const { width, height } = metadata;

        console.log(`📸 Processing ${filename} (${width}x${height})`);

        // Calculate scale to fit within target while maintaining aspect ratio
        const scale = Math.min(
            (TARGET_WIDTH * 0.8) / width,  // Max 80% of target width
            (TARGET_HEIGHT * 0.8) / height  // Max 80% of target height
        );

        const newWidth = Math.round(width * scale);
        const newHeight = Math.round(height * scale);

        // Calculate position to center the image
        const left = Math.round((TARGET_WIDTH - newWidth) / 2);
        const top = Math.round((TARGET_HEIGHT - newHeight) / 2);

        // Create background with gradient effect
        const background = await sharp({
            create: {
                width: TARGET_WIDTH,
                height: TARGET_HEIGHT,
                channels: 4,
                background: BACKGROUND_COLOR
            }
        }).png().toBuffer();

        // Resize original image
        const resizedImage = await sharp(inputPath)
            .resize(newWidth, newHeight, {
                fit: 'inside',
                withoutEnlargement: false
            })
            .png()
            .toBuffer();

        // Composite: place resized image on background
        await sharp(background)
            .composite([
                {
                    input: resizedImage,
                    left: left,
                    top: top
                }
            ])
            .png()
            .toFile(outputPath);

        console.log(`✅ Saved ${filename} (${TARGET_WIDTH}x${TARGET_HEIGHT})`);
    } catch (error) {
        console.error(`❌ Error processing ${filename}:`, error.message);
    }
}

async function main() {
    console.log('🎨 Chrome Web Store Screenshot Resizer\n');
    console.log(`Target size: ${TARGET_WIDTH}x${TARGET_HEIGHT}\n`);

    // Create output directory
    if (!fs.existsSync(OUTPUT_DIR)) {
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    // Process each screenshot
    for (const screenshot of screenshots) {
        await resizeScreenshot(screenshot);
    }

    console.log('\n✨ Done! Check screenshots/resized/ folder');
}

main().catch(console.error);
