# JustDial Scraper - Usage Guide

## ✅ Problem Resolved

The Puppeteer browser launch issue on macOS has been fixed! The script now uses your system Chrome instead of the bundled Chromium.

## 📁 Available Scripts

### 1. **scrape-justdial-final.js** (Recommended ⭐)
The most advanced version with:
- Auto-scrolling to load lazy content
- Attempts to click "Show Number" buttons
- Phone number extraction from page content
- Takes screenshots for debugging
- Better data cleaning

**Run with:**
```bash
npm start
# or
node scrape-justdial-final.js
```

### 2. **scrape-justdial.js** (Basic Puppeteer)
Basic Puppeteer version without advanced features.

**Run with:**
```bash
npm run scrape:basic
# or
node scrape-justdial.js
```

### 3. **scrape-justdial-simple.js** (Lightweight)
Uses axios + cheerio instead of Puppeteer. Faster but may miss dynamic content.

**Run with:**
```bash
npm run scrape:simple
# or
node scrape-justdial-simple.js
```

## 📊 What Gets Extracted

The scraper extracts:

✓ Business name
✓ Complete address
✓ City, state, pincode
✓ Phone numbers (multiple)
✓ Email address
✓ GSTIN (Tax ID)
✓ Ratings and reviews
✓ Business category
✓ Services offered
✓ Operating hours
✓ Payment methods
✓ Social media links
✓ Website URL
✓ Business description

## 📤 Output Files

After running the scraper, you'll get:

1. **business-details.json** - Extracted business data in JSON format
2. **page-screenshot.png** - Full page screenshot for debugging

## 🔧 Customization

To scrape a different business page:

1. Open [scrape-justdial-final.js](scrape-justdial-final.js)
2. Change the URL in the CONFIG object:

```javascript
const CONFIG = {
  url: 'YOUR_JUSTDIAL_URL_HERE',
  outputFile: 'business-details.json',
  screenshotFile: 'page-screenshot.png',
  waitTimeout: 20000,
  debug: true
};
```

## 🎯 Example Output

```json
{
  "businessName": "Go Green Industries",
  "city": "Coimbatore",
  "state": "Tamil Nadu",
  "pincode": "641021",
  "phoneNumbers": ["9894160002", "8590065664"],
  "email": "gogreen.indus@gmail.com",
  "gstin": "33AKEPC8143L1Z8",
  "timings": "Open until 8:00 pm",
  "scrapedAt": "2025-12-25T12:47:15.425Z"
}
```

## 📝 Important Notes

### Phone Numbers
The scraper extracts all numbers found on the page. Some may be:
- Business contact numbers (actual)
- IDs or reference numbers
- Numbers from ads or other listings

**Tip:** The first few phone numbers are usually the most relevant.

### Data Protection
JustDial may hide some information (like phone numbers) behind buttons or login walls. The scraper tries to:
- Click "Show Number" buttons
- Scroll the page to load hidden content
- Extract from page source

### Rate Limiting
Be respectful of JustDial's servers:
- Don't run the scraper too frequently
- Add delays between requests if scraping multiple pages
- Consider using their official API if available

## 🐛 Troubleshooting

### No phone numbers extracted
- Check `page-screenshot.png` to see if numbers are visible
- Numbers might be behind a login/signup wall
- Try visiting the page manually first

### Missing data fields
- Some fields may not be available for all businesses
- Check the screenshot to verify what's visible on the page

### Script fails/hangs
- Increase `waitTimeout` in CONFIG
- Check your internet connection
- Ensure Chrome is installed at the default location

## 🔄 Scraping Multiple Pages

To scrape multiple businesses, you can:

1. Create a list of URLs
2. Loop through them
3. Add delays between requests

Example:

```javascript
const urls = [
  'https://www.justdial.com/...',
  'https://www.justdial.com/...',
];

for (const url of urls) {
  // Update CONFIG.url
  // Run scraper
  // Wait 5 seconds
  await new Promise(r => setTimeout(r, 5000));
}
```

## ⚖️ Legal & Ethical Use

- Respect JustDial's Terms of Service
- Use scraped data responsibly
- Don't overload their servers
- Consider rate limiting
- Use official APIs when available

## 🆘 Support

If you encounter issues:
1. Check `page-screenshot.png` to see what the scraper sees
2. Verify the URL is correct
3. Try the simple version if Puppeteer fails
4. Check Chrome installation path

---

**Current Status:** ✅ Fully Working
**Last Tested:** 2025-12-25
**Platform:** macOS (Darwin 25.1.0)
