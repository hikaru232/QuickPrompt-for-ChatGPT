/**
 * Promotional Tile Generator for Chrome Web Store
 * Creates tiles with gradient background and app branding
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const OUTPUT_DIR = path.join(__dirname, '../screenshots/promo');
const ICON_PATH = path.join(__dirname, '../icons/icon128.png');

// Tile specifications
const TILES = [
    { name: 'small_promo_tile.png', width: 440, height: 280 },
    { name: 'large_promo_tile.png', width: 1400, height: 560 },
    { name: 'marquee_tile.png', width: 920, height: 680 }
];

async function createGradientBackground(width, height) {
    // Create a gradient from purple to indigo
    const svg = `
    <svg width="${width}" height="${height}">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#6366f1;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#8b5cf6;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#a855f7;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#grad)"/>
      
      <!-- Decorative circles -->
      <circle cx="${width * 0.1}" cy="${height * 0.2}" r="${Math.min(width, height) * 0.15}" fill="rgba(255,255,255,0.05)"/>
      <circle cx="${width * 0.85}" cy="${height * 0.7}" r="${Math.min(width, height) * 0.2}" fill="rgba(255,255,255,0.05)"/>
      <circle cx="${width * 0.5}" cy="${height * 1.1}" r="${Math.min(width, height) * 0.3}" fill="rgba(255,255,255,0.03)"/>
    </svg>
  `;

    return sharp(Buffer.from(svg)).png().toBuffer();
}

async function createTextOverlay(width, height, isSmall = false) {
    const fontSize = isSmall ? 24 : 48;
    const subtitleSize = isSmall ? 14 : 24;
    const taglineSize = isSmall ? 12 : 18;

    const svg = `
    <svg width="${width}" height="${height}">
      <style>
        .title { 
          fill: white; 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; 
          font-weight: 700; 
        }
        .subtitle { 
          fill: rgba(255,255,255,0.9); 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; 
          font-weight: 500; 
        }
        .tagline { 
          fill: rgba(255,255,255,0.7); 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; 
          font-weight: 400; 
        }
        .emoji {
          font-size: ${fontSize * 1.2}px;
        }
      </style>
      
      <!-- Main title -->
      <text x="${width / 2}" y="${height * 0.42}" text-anchor="middle" class="title" font-size="${fontSize}">
        <tspan class="emoji">⚡</tspan> QuickPrompt
      </text>
      
      <!-- Subtitle -->
      <text x="${width / 2}" y="${height * 0.55}" text-anchor="middle" class="subtitle" font-size="${subtitleSize}">
        for ChatGPT
      </text>
      
      <!-- Tagline -->
      <text x="${width / 2}" y="${height * 0.72}" text-anchor="middle" class="tagline" font-size="${taglineSize}">
        Save and instantly insert your favorite prompts
      </text>
      
      <!-- Features (for larger tiles) -->
      ${!isSmall ? `
        <text x="${width / 2}" y="${height * 0.85}" text-anchor="middle" class="tagline" font-size="${taglineSize * 0.9}">
          🚀 One-Click Insert  •  ⌨️ Keyboard Shortcuts  •  🌍 EN/JP
        </text>
      ` : ''}
    </svg>
  `;

    return sharp(Buffer.from(svg)).png().toBuffer();
}

async function createPromoTile(tile) {
    const { name, width, height } = tile;
    const isSmall = width <= 500;

    console.log(`📸 Creating ${name} (${width}x${height})`);

    try {
        // Create gradient background
        const background = await createGradientBackground(width, height);

        // Create text overlay
        const textOverlay = await createTextOverlay(width, height, isSmall);

        // Load and resize icon
        const iconSize = isSmall ? 48 : 80;
        let iconBuffer;

        if (fs.existsSync(ICON_PATH)) {
            iconBuffer = await sharp(ICON_PATH)
                .resize(iconSize, iconSize)
                .png()
                .toBuffer();
        }

        // Composite all layers
        const composites = [
            { input: textOverlay, left: 0, top: 0 }
        ];

        // Add icon at bottom center (optional)
        // if (iconBuffer) {
        //   composites.push({
        //     input: iconBuffer,
        //     left: Math.round((width - iconSize) / 2),
        //     top: Math.round(height * 0.75)
        //   });
        // }

        await sharp(background)
            .composite(composites)
            .png()
            .toFile(path.join(OUTPUT_DIR, name));

        console.log(`✅ Saved ${name}`);
    } catch (error) {
        console.error(`❌ Error creating ${name}:`, error.message);
    }
}

async function main() {
    console.log('🎨 Chrome Web Store Promotional Tile Generator\n');

    // Create output directory
    if (!fs.existsSync(OUTPUT_DIR)) {
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    // Create each tile
    for (const tile of TILES) {
        await createPromoTile(tile);
    }

    console.log('\n✨ Done! Check screenshots/promo/ folder');
}

main().catch(console.error);
