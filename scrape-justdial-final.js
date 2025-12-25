/**
 * JustDial Business Scraper - Final Optimized Version
 * Handles dynamic content, click actions, and screenshots for debugging
 */

const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const XLSX = require('xlsx');

// Configuration
const CONFIG = {
  url: 'https://www.justdial.com/Coimbatore/Go-Green-Industries-Opposite-Vaiking-Industries-Sidco-Industrial-Estate/0422PX422-X422-200320170514-K5G8_BZDET?cat_b2b_flag=1&searchfrom=lst&bd=1&mncatname=Door%20Manufacturers-Modular&ncatid=14512878&ftterm=&thumbnail=',
  outputFile: 'business-details.json',
  excelFile: 'business-details.xlsx',
  screenshotFile: 'page-screenshot.png',
  waitTimeout: 20000,
  debug: true
};

/**
 * Convert scraped data to Excel format
 */
function saveToExcel(data, filename) {
  // Flatten the data for Excel
  const flatData = {
    'Business Name': data.businessName || '',
    'Address': data.address || '',
    'Locality': data.locality || '',
    'City': data.city || '',
    'State': data.state || '',
    'Pincode': data.pincode || '',
    'Email': data.email || '',
    'Website': data.website || '',
    'Rating': data.rating || '',
    'Total Reviews': data.totalReviews || '',
    'Category': data.category || '',
    'Timings': data.timings || '',
    'GSTIN': data.gstin || '',
    'Year Established': data.yearEstablished || '',
    'About': data.about || '',
    'Scraped At': data.scrapedAt || '',
    'Source URL': data.sourceUrl || ''
  };

  // Add phone numbers (comma-separated)
  if (data.phoneNumbers && data.phoneNumbers.length > 0) {
    flatData['Phone Numbers'] = data.phoneNumbers.join(', ');
    // Also add individual columns for first 5 phone numbers
    data.phoneNumbers.slice(0, 5).forEach((phone, index) => {
      flatData[`Phone ${index + 1}`] = phone;
    });
  }

  // Add services (comma-separated)
  if (data.services && data.services.length > 0) {
    flatData['Services'] = data.services.join(', ');
  }

  // Add payment methods (comma-separated)
  if (data.paymentMethods && data.paymentMethods.length > 0) {
    flatData['Payment Methods'] = data.paymentMethods.join(', ');
  }

  // Add social media
  if (data.socialMedia) {
    flatData['Facebook'] = data.socialMedia.facebook || '';
    flatData['Instagram'] = data.socialMedia.instagram || '';
    flatData['LinkedIn'] = data.socialMedia.linkedin || '';
    flatData['Twitter'] = data.socialMedia.twitter || '';
    flatData['YouTube'] = data.socialMedia.youtube || '';
  }

  // Create worksheet from data (single row)
  const ws = XLSX.utils.json_to_sheet([flatData]);

  // Set column widths
  const colWidths = [
    { wch: 30 }, // Business Name
    { wch: 50 }, // Address
    { wch: 20 }, // Locality
    { wch: 15 }, // City
    { wch: 15 }, // State
    { wch: 10 }, // Pincode
    { wch: 30 }, // Email
    { wch: 40 }, // Website
  ];
  ws['!cols'] = colWidths;

  // Create workbook and add worksheet
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Business Details');

  // Write to file
  XLSX.writeFile(wb, filename);
}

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
      '--disable-gpu',
      '--window-size=1920,1080'
    ]
  });

  try {
    const page = await browser.newPage();

    // Set viewport and user agent
    await page.setViewport({ width: 1920, height: 1080 });
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    console.log('🌐 Navigating to JustDial page...');
    await page.goto(CONFIG.url, {
      waitUntil: 'networkidle2',
      timeout: CONFIG.waitTimeout
    });

    console.log('⏳ Waiting for dynamic content to load...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Scroll to load lazy-loaded content
    console.log('📜 Scrolling page to load all content...');
    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let totalHeight = 0;
        const distance = 100;
        const timer = setInterval(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollBy(0, distance);
          totalHeight += distance;

          if (totalHeight >= scrollHeight) {
            clearInterval(timer);
            resolve();
          }
        }, 100);
      });
    });

    // Scroll back to top
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Try to click "Show Number" button if exists
    try {
      console.log('📞 Attempting to reveal phone numbers...');
      const showNumberButton = await page.$('button[class*="show"], a[class*="show"], [onclick*="phone"], [onclick*="tel"]');
      if (showNumberButton) {
        await showNumberButton.click();
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } catch (e) {
      console.log('   (No show number button found)');
    }

    // Take screenshot for debugging
    if (CONFIG.debug) {
      await page.screenshot({ path: CONFIG.screenshotFile, fullPage: true });
      console.log(`📸 Screenshot saved to ${CONFIG.screenshotFile}`);
    }

    console.log('🔍 Extracting business details...');

    // Extract all business details
    const businessDetails = await page.evaluate(() => {
      // Helper functions
      const getText = (selector) => {
        const el = document.querySelector(selector);
        return el ? el.textContent.trim() : null;
      };

      const getTexts = (selector) => {
        return Array.from(document.querySelectorAll(selector))
          .map(el => el.textContent.trim())
          .filter(t => t);
      };

      const getAttr = (selector, attr) => {
        const el = document.querySelector(selector);
        return el ? el.getAttribute(attr) : null;
      };

      // Extract phone numbers from various sources
      const extractPhones = () => {
        const phones = new Set();
        const text = document.body.textContent;

        // Pattern for Indian phone numbers
        const phonePattern = /(?:(?:\+|00)91[\s-]?)?(?:\d{5}[\s-]?\d{5}|\d{10})/g;
        const matches = text.match(phonePattern);

        if (matches) {
          matches.forEach(phone => {
            const cleaned = phone.replace(/[^\d]/g, '');
            if (cleaned.length === 10 || cleaned.length === 12) {
              phones.add(cleaned);
            }
          });
        }

        // Check href attributes
        document.querySelectorAll('a[href^="tel:"]').forEach(el => {
          const phone = el.getAttribute('href').replace('tel:', '').replace(/[^\d]/g, '');
          if (phone.length >= 10) phones.add(phone);
        });

        return Array.from(phones);
      };

      // Extract email
      const extractEmail = () => {
        const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
        const text = document.body.textContent;
        const matches = text.match(emailPattern);
        return matches ? matches[0] : null;
      };

      // Extract GSTIN
      const extractGSTIN = () => {
        const match = document.body.textContent.match(/GSTIN\s*:?\s*([A-Z0-9]{15})/i);
        return match ? match[1] : null;
      };

      // Extract and clean address
      const extractAddress = () => {
        // Try multiple selectors
        const selectors = [
          '.mrehover',
          '[itemprop="address"]',
          '.address',
          '.loc',
          '.addressBox'
        ];

        for (const selector of selectors) {
          const el = document.querySelector(selector);
          if (el) {
            let addr = el.textContent.trim();
            // Clean up
            addr = addr
              .replace(/Get Directions/gi, '')
              .replace(/Copy/gi, '')
              .replace(/Show Number/gi, '')
              .replace(/Whatsapp/gi, '')
              .replace(/Contact/gi, '')
              .replace(/Address/gi, '')
              .replace(/Send Enquiry.*/gi, '')
              .replace(/Get info via.*/gi, '')
              .replace(/Share/gi, '')
              .replace(/Tap to rate/gi, '')
              .replace(/Edit this Listing/gi, '')
              .replace(/Add Website/gi, '')
              .replace(/GSTIN.*/gi, '')
              .replace(/Open\s+until.*/gi, '')
              .replace(/Actual hours.*/gi, '')
              .replace(/Suggest New.*/gi, '')
              .replace(/\s+/g, ' ')
              .trim();

            if (addr && addr.length > 10) return addr;
          }
        }
        return null;
      };

      // Extract pincode
      const extractPincode = () => {
        const match = document.body.textContent.match(/\b\d{6}\b/);
        return match ? match[0] : null;
      };

      return {
        // Basic Information
        businessName: getText('h1') || getText('.fn') || getText('[itemprop="name"]'),

        // Contact Information
        address: extractAddress(),
        locality: getText('.loc')?.split(',')[0],
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: extractPincode(),

        phoneNumbers: extractPhones(),
        email: extractEmail(),

        website: getAttr('a[title*="website" i]', 'href') ||
          getAttr('a[class*="website"]', 'href'),

        // Ratings & Reviews
        rating: getText('.rating-val') || getText('[class*="rating"]'),
        totalReviews: getText('.rt_count') || getText('[class*="review"]'),

        // Business Details
        category: getText('.catgname') || getText('[class*="category"]'),
        services: getTexts('.tag-comp li').concat(getTexts('.services li')),

        // Timing
        timings: getText('.opened') || getText('[class*="timing"]'),

        // Payment Methods
        paymentMethods: getTexts('.upilogos span').concat(getTexts('[class*="payment"] li')),

        // Additional Info
        gstin: extractGSTIN(),
        yearEstablished: getText('[class*="year"]') || getText('[class*="established"]'),

        // About
        about: getText('.jdDesc') || getText('[class*="about"]'),

        // Social Media
        socialMedia: {
          facebook: getAttr('a[href*="facebook.com"]', 'href'),
          instagram: getAttr('a[href*="instagram.com"]', 'href'),
          linkedin: getAttr('a[href*="linkedin.com"]', 'href'),
          twitter: getAttr('a[href*="twitter.com"]', 'href'),
          youtube: getAttr('a[href*="youtube.com"]', 'href')
        },

        // Meta
        scrapedAt: new Date().toISOString(),
        sourceUrl: window.location.href
      };
    });

    // Clean up data
    const cleanedData = {};
    for (const [key, value] of Object.entries(businessDetails)) {
      if (Array.isArray(value) && value.length > 0) {
        cleanedData[key] = value;
      } else if (typeof value === 'object' && value !== null) {
        const cleaned = Object.fromEntries(
          Object.entries(value).filter(([_, v]) => v && v !== '')
        );
        if (Object.keys(cleaned).length > 0) cleanedData[key] = cleaned;
      } else if (value && value !== '') {
        cleanedData[key] = value;
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log('📋 BUSINESS DETAILS EXTRACTED');
    console.log('='.repeat(50) + '\n');
    console.log(JSON.stringify(cleanedData, null, 2));
    console.log('\n' + '='.repeat(50) + '\n');

    // Save to JSON file
    await fs.writeFile(
      CONFIG.outputFile,
      JSON.stringify(cleanedData, null, 2),
      'utf-8'
    );

    // Save to Excel file
    saveToExcel(cleanedData, CONFIG.excelFile);

    console.log(`✅ Data saved to: ${CONFIG.outputFile}`);
    console.log(`✅ Excel file saved to: ${CONFIG.excelFile}`);
    console.log(`📊 Total fields extracted: ${Object.keys(cleanedData).length}`);

    if (cleanedData.phoneNumbers && cleanedData.phoneNumbers.length > 0) {
      console.log(`📞 Phone numbers found: ${cleanedData.phoneNumbers.length}`);
    } else {
      console.log('⚠️  Phone numbers may be hidden - check screenshot');
    }

    return cleanedData;

  } catch (error) {
    console.error('❌ Error during scraping:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

// Run the scraper
if (require.main === module) {
  console.log('\n🚀 Starting JustDial scraper...\n');

  scrapeBusinessDetails()
    .then((data) => {
      console.log('\n✨ Scraping completed successfully!\n');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Scraping failed:', error.message);
      console.log('\n💡 Tip: Check the screenshot file for debugging\n');
      process.exit(1);
    });
}

module.exports = { scrapeBusinessDetails, CONFIG };
