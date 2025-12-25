/**
 * JustDial Business Scraper (Simple Version)
 * Uses axios + cheerio - lighter weight but may not work if page requires JS
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs').promises;

// Configuration
const CONFIG = {
  url: 'https://www.justdial.com/Coimbatore/Go-Green-Industries-Opposite-Vaiking-Industries-Sidco-Industrial-Estate/0422PX422-X422-200320170514-K5G8_BZDET?cat_b2b_flag=1&searchfrom=lst&bd=1&mncatname=Door%20Manufacturers-Modular&ncatid=14512878&ftterm=&thumbnail=',
  outputFile: 'business-details-simple.json',
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
};

/**
 * Extract text content from element
 */
function getText($, selector) {
  const element = $(selector);
  return element.length ? element.text().trim() : null;
}

/**
 * Extract multiple text contents
 */
function getTexts($, selector) {
  return $(selector)
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(text => text);
}

/**
 * Extract attribute value
 */
function getAttr($, selector, attr) {
  const element = $(selector);
  return element.length ? element.attr(attr) : null;
}

/**
 * Main scraping function
 */
async function scrapeBusinessDetails() {
  try {
    console.log('Fetching JustDial page...');

    const response = await axios.get(CONFIG.url, {
      headers: {
        'User-Agent': CONFIG.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      },
      timeout: 10000
    });

    console.log('Parsing HTML...');
    const $ = cheerio.load(response.data);

    console.log('Extracting business details...');

    // Extract business details
    const businessDetails = {
      // Basic Information
      businessName: getText($, '.fn') || getText($, 'h1') || getText($, '[itemprop="name"]'),

      // Contact Information
      address: getText($, '.mrehover') || getText($, '[itemprop="streetAddress"]'),
      locality: getText($, '.loc') || getText($, '[itemprop="addressLocality"]'),
      pincode: getText($, '[itemprop="postalCode"]'),

      phoneNumbers: getTexts($, '.telnowpr, .tel, [class*="phone"]')
        .filter(text => text.match(/\d{10}/)),

      email: getText($, '[class*="email"]') ||
             $('a[href^="mailto:"]').attr('href')?.replace('mailto:', ''),

      website: getText($, '[class*="website"]') ||
               $('a[href*="http"]').first().attr('href'),

      // Ratings & Reviews
      rating: getText($, '.rating-val, [itemprop="ratingValue"]'),
      totalReviews: getText($, '.rt_count, [itemprop="reviewCount"]'),

      // Business Details
      category: getText($, '[class*="category"]') || getText($, '.catgname'),
      services: getTexts($, '.services li, .tag-comp li, [class*="service"]'),

      // Timing
      timings: getText($, '.opened, .timing, [class*="timing"]'),

      // Payment Methods
      paymentMethods: getTexts($, '[class*="payment"] li, .upilogos span'),

      // Description
      description: getText($, '[class*="description"], .jdDesc, .about'),

      // Additional Info
      yearEstablished: getText($, '[class*="year"], [class*="established"]'),

      // Social Media
      socialMedia: {
        facebook: getAttr($, 'a[href*="facebook.com"]', 'href'),
        instagram: getAttr($, 'a[href*="instagram.com"]', 'href'),
        linkedin: getAttr($, 'a[href*="linkedin.com"]', 'href'),
        twitter: getAttr($, 'a[href*="twitter.com"]', 'href')
      },

      // Images
      images: $('img[src*="justdial"]')
        .map((_, img) => $(img).attr('src'))
        .get()
        .filter(src => src && !src.includes('icon') && !src.includes('logo'))
        .slice(0, 10),

      // Meta information
      scrapedAt: new Date().toISOString(),
      sourceUrl: CONFIG.url
    };

    // Clean up empty values
    const cleanedData = Object.fromEntries(
      Object.entries(businessDetails).filter(([_, value]) => {
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object' && value !== null) {
          return Object.values(value).some(v => v !== null && v !== '');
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
    if (error.response) {
      console.error(`HTTP Error: ${error.response.status} - ${error.response.statusText}`);
    } else if (error.request) {
      console.error('No response received from server');
    } else {
      console.error('Error:', error.message);
    }
    throw error;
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
      console.error('\nScraping failed:', error.message);
      console.log('\nNote: If this simple version doesn\'t work, try using scrape-justdial.js (Puppeteer version) instead.');
      process.exit(1);
    });
}

module.exports = { scrapeBusinessDetails };
