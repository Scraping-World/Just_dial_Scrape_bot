/**
 * JustDial Business Scraper - Enhanced Version
 * Improved selectors and data extraction
 */

const puppeteer = require('puppeteer');
const fs = require('fs').promises;

// Configuration
const CONFIG = {
  url: 'https://www.justdial.com/Coimbatore/Go-Green-Industries-Opposite-Vaiking-Industries-Sidco-Industrial-Estate/0422PX422-X422-200320170514-K5G8_BZDET?cat_b2b_flag=1&searchfrom=lst&bd=1&mncatname=Door%20Manufacturers-Modular&ncatid=14512878&ftterm=&thumbnail=',
  outputFile: 'business-details.json',
  waitTimeout: 15000
};

/**
 * Main scraping function
 */
async function scrapeBusinessDetails() {
  // Try to find system Chrome installation
  const executablePath = process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : undefined;

  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: executablePath,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--disable-gpu'
    ]
  });

  try {
    const page = await browser.newPage();

    // Set viewport and user agent
    await page.setViewport({ width: 1920, height: 1080 });
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    console.log('Navigating to JustDial page...');
    await page.goto(CONFIG.url, {
      waitUntil: 'networkidle2',
      timeout: CONFIG.waitTimeout
    });

    // Wait a bit for dynamic content to load
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log('Extracting business details...');

    // Extract all business details with improved selectors
    const businessDetails = await page.evaluate(() => {
      const getTextContent = (selector) => {
        const element = document.querySelector(selector);
        return element ? element.textContent.trim() : null;
      };

      const getTextContents = (selector) => {
        const elements = document.querySelectorAll(selector);
        return Array.from(elements).map(el => el.textContent.trim()).filter(t => t);
      };

      const getAttribute = (selector, attr) => {
        const element = document.querySelector(selector);
        return element ? element.getAttribute(attr) : null;
      };

      // Helper to extract phone numbers
      const extractPhoneNumbers = () => {
        const phones = [];

        // Try different selectors for phone numbers
        const phoneElements = document.querySelectorAll('[class*="tel"], [class*="phone"], .telCon, .contact-info a[href^="tel:"]');
        phoneElements.forEach(el => {
          const text = el.textContent || el.getAttribute('href') || '';
          const matches = text.match(/\d{10,}/g);
          if (matches) phones.push(...matches);
        });

        // Also check onclick attributes
        document.querySelectorAll('[onclick*="tel"]').forEach(el => {
          const onclick = el.getAttribute('onclick');
          const matches = onclick.match(/\d{10,}/g);
          if (matches) phones.push(...matches);
        });

        return [...new Set(phones)]; // Remove duplicates
      };

      // Extract GSTIN
      const extractGSTIN = () => {
        const gstMatch = document.body.textContent.match(/GSTIN\s*:\s*([A-Z0-9]+)/i);
        return gstMatch ? gstMatch[1] : null;
      };

      // Extract address more carefully
      const extractAddress = () => {
        const addressEl = document.querySelector('.mrehover, [class*="address"], .loc');
        if (!addressEl) return null;

        let address = addressEl.textContent.trim();
        // Clean up common unwanted text
        address = address.replace(/Get Directions/gi, '')
                        .replace(/Copy/gi, '')
                        .replace(/Show Number/gi, '')
                        .replace(/Whatsapp/gi, '')
                        .replace(/Contact/gi, '')
                        .replace(/Address/gi, '')
                        .trim();
        return address || null;
      };

      // Extract rating
      const extractRating = () => {
        const ratingText = getTextContent('.rating-val, [class*="rating"], .star-rating');
        if (!ratingText) return null;
        const match = ratingText.match(/(\d+\.?\d*)/);
        return match ? match[1] : null;
      };

      // Extract reviews count
      const extractReviews = () => {
        const reviewText = getTextContent('.rt_count, [class*="review"], .votes');
        if (!reviewText) return null;
        const match = reviewText.match(/(\d+)/);
        return match ? match[1] : null;
      };

      return {
        // Basic Information
        businessName: getTextContent('h1, .fn, [itemprop="name"]'),

        // Contact Information
        address: extractAddress(),
        locality: getTextContent('.loc, [itemprop="addressLocality"]')?.split(',')[0],
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: getTextContent('[itemprop="postalCode"]') ||
                 (getTextContent('.mrehover')?.match(/\d{6}/)?.[0]),

        phoneNumbers: extractPhoneNumbers(),

        email: (document.querySelector('a[href^="mailto:"]')?.href.replace('mailto:', '')) ||
               getTextContent('[class*="email"]'),

        website: getAttribute('a[title*="website" i], a[class*="website"]', 'href'),

        // Ratings & Reviews
        rating: extractRating(),
        totalReviews: extractReviews(),

        // Business Details
        category: getTextContent('.catgname, [class*="category"]'),
        subCategories: getTextContents('.tag-comp li, .services li'),

        // Timing
        timings: getTextContent('.opened, [class*="timing"], .hours')?.replace(/Actual hours may differ/gi, '').trim(),

        // Payment Methods
        paymentMethods: getTextContents('.upilogos span, [class*="payment"] li, .payment-mode'),

        // Additional Info
        yearEstablished: getTextContent('[class*="year"], [class*="established"]'),
        gstin: extractGSTIN(),

        // Description
        about: getTextContent('.jdDesc, [class*="about"], .business-description'),

        // Social Media
        socialMedia: {
          facebook: getAttribute('a[href*="facebook.com"]', 'href'),
          instagram: getAttribute('a[href*="instagram.com"]', 'href'),
          linkedin: getAttribute('a[href*="linkedin.com"]', 'href'),
          twitter: getAttribute('a[href*="twitter.com"]', 'href')
        },

        // Images (filter out tracking pixels and small images)
        images: Array.from(document.querySelectorAll('img'))
          .map(img => ({
            src: img.src,
            alt: img.alt,
            width: img.naturalWidth || 0,
            height: img.naturalHeight || 0
          }))
          .filter(img =>
            img.src.includes('justdial') &&
            !img.src.includes('bat.bing') &&
            !img.src.includes('icon') &&
            !img.src.includes('logo') &&
            img.width > 100
          )
          .map(img => img.src)
          .slice(0, 10),

        // Meta information
        scrapedAt: new Date().toISOString(),
        sourceUrl: window.location.href
      };
    });

    // Clean up empty values
    const cleanedData = {};
    for (const [key, value] of Object.entries(businessDetails)) {
      if (Array.isArray(value)) {
        if (value.length > 0) cleanedData[key] = value;
      } else if (typeof value === 'object' && value !== null) {
        const cleanedObj = Object.fromEntries(
          Object.entries(value).filter(([_, v]) => v !== null && v !== '')
        );
        if (Object.keys(cleanedObj).length > 0) cleanedData[key] = cleanedObj;
      } else if (value !== null && value !== '') {
        cleanedData[key] = value;
      }
    }

    console.log('\n=== Business Details Extracted ===\n');
    console.log(JSON.stringify(cleanedData, null, 2));

    // Save to file
    await fs.writeFile(
      CONFIG.outputFile,
      JSON.stringify(cleanedData, null, 2),
      'utf-8'
    );

    console.log(`\n✓ Data saved to ${CONFIG.outputFile}`);
    console.log(`✓ Total fields extracted: ${Object.keys(cleanedData).length}`);

    return cleanedData;

  } catch (error) {
    console.error('Error during scraping:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

// Run the scraper
if (require.main === module) {
  scrapeBusinessDetails()
    .then(() => {
      console.log('\n✓ Scraping completed successfully!\n');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n✗ Scraping failed:', error.message);
      process.exit(1);
    });
}

module.exports = { scrapeBusinessDetails };
