/**
 * JustDial Business Scraper
 * Scrapes business details from a JustDial business page
 */

const puppeteer = require('puppeteer');
const fs = require('fs').promises;

// Configuration
const CONFIG = {
  url: 'https://www.justdial.com/Coimbatore/Go-Green-Industries-Opposite-Vaiking-Industries-Sidco-Industrial-Estate/0422PX422-X422-200320170514-K5G8_BZDET?cat_b2b_flag=1&searchfrom=lst&bd=1&mncatname=Door%20Manufacturers-Modular&ncatid=14512878&ftterm=&thumbnail=',
  outputFile: 'business-details.json',
  waitTimeout: 10000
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
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    console.log('Navigating to JustDial page...');
    await page.goto(CONFIG.url, {
      waitUntil: 'networkidle2',
      timeout: CONFIG.waitTimeout
    });

    // Wait for main content to load
    await page.waitForSelector('.fn', { timeout: CONFIG.waitTimeout }).catch(() => {
      console.log('Main content selector not found, continuing anyway...');
    });

    console.log('Extracting business details...');

    // Extract all business details
    const businessDetails = await page.evaluate(() => {
      const getTextContent = (selector) => {
        const element = document.querySelector(selector);
        return element ? element.textContent.trim() : null;
      };

      const getTextContents = (selector) => {
        const elements = document.querySelectorAll(selector);
        return Array.from(elements).map(el => el.textContent.trim());
      };

      const getAttribute = (selector, attr) => {
        const element = document.querySelector(selector);
        return element ? element.getAttribute(attr) : null;
      };

      return {
        businessName: getTextContent('.fn') || getTextContent('h1'),

        // Contact Information
        address: getTextContent('.mrehover') || getTextContent('[class*="address"]'),
        locality: getTextContent('.loc') || getTextContent('[itemprop="addressLocality"]'),
        pincode: getTextContent('[itemprop="postalCode"]'),

        phoneNumbers: getTextContents('.telnowpr, .tel, [class*="phone"]').filter(text => text.match(/\d{10}/)),

        email: getTextContent('[class*="email"]') ||
               (document.querySelector('a[href^="mailto:"]')?.href.replace('mailto:', '')),

        website: getTextContent('[class*="website"]') ||
                 (document.querySelector('a[href*="http"]')?.href),

        // Ratings & Reviews
        rating: getTextContent('.rating-val, [itemprop="ratingValue"]'),
        totalReviews: getTextContent('.rt_count, [itemprop="reviewCount"]'),

        // Business Details
        category: getTextContent('[class*="category"]') || getTextContent('.catgname'),
        services: getTextContents('.services li, .tag-comp li, [class*="service"]'),

        // Timing
        timings: getTextContent('.opened, .timing, [class*="timing"]'),

        // Payment Methods
        paymentMethods: getTextContents('[class*="payment"] li, .upilogos span'),

        // Description
        description: getTextContent('[class*="description"], .jdDesc, .about'),

        // Additional Info
        yearEstablished: getTextContent('[class*="year"], [class*="established"]'),

        // Social Media
        socialMedia: {
          facebook: getAttribute('a[href*="facebook.com"]', 'href'),
          instagram: getAttribute('a[href*="instagram.com"]', 'href'),
          linkedin: getAttribute('a[href*="linkedin.com"]', 'href'),
          twitter: getAttribute('a[href*="twitter.com"]', 'href')
        },

        // Images
        images: Array.from(document.querySelectorAll('img[src*="justdial"]'))
          .map(img => img.src)
          .filter(src => !src.includes('icon') && !src.includes('logo'))
          .slice(0, 10), // Limit to first 10 images

        // Meta information
        scrapedAt: new Date().toISOString(),
        sourceUrl: window.location.href
      };
    });

    // Clean up empty values
    const cleanedData = Object.fromEntries(
      Object.entries(businessDetails).filter(([_, value]) => {
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object' && value !== null) {
          return Object.values(value).some(v => v !== null);
        }
        return value !== null && value !== '';
      })
    );

    console.log('Business details extracted successfully!');
    console.log(JSON.stringify(cleanedData, null, 2));

    // Save to file
    await fs.writeFile(
      CONFIG.outputFile,
      JSON.stringify(cleanedData, null, 2),
      'utf-8'
    );

    console.log(`\nData saved to ${CONFIG.outputFile}`);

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
      console.log('\nScraping completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\nScraping failed:', error);
      process.exit(1);
    });
}

module.exports = { scrapeBusinessDetails };
