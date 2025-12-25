# JustDial Business Scraper

A Node.js script to scrape business details from JustDial business pages.

## ✅ Status: Working

The macOS Puppeteer launch issue has been resolved! The scraper now uses your system Chrome browser.

## 🎨 New: Admin Panel UI

A modern, professional web interface for managing your scraping bot!
- **Location:** [admin-panel.html](admin-panel.html)
- **Quick Start:** Just open the file in your browser - no setup required!
- **Features:** Feature selection, bot control, activity logs, dark/light mode
- **Guide:** See [ADMIN-PANEL-GUIDE.md](ADMIN-PANEL-GUIDE.md) for integration details

```bash
# Open the admin panel
open admin-panel.html
```

## Features

Extracts comprehensive business information:
- ✅ Business name and category
- ✅ Complete address, city, state, pincode
- ✅ Phone numbers (multiple contacts)
- ✅ Email address
- ✅ Website URL
- ✅ GSTIN (Tax Registration Number)
- ✅ Ratings and review count
- ✅ Services offered
- ✅ Operating hours/timings
- ✅ Payment methods accepted
- ✅ Business description
- ✅ Social media links (Facebook, Instagram, LinkedIn, Twitter, YouTube)
- ✅ Screenshots for debugging

## Installation

1. Install dependencies:
```bash
npm install
```

## Usage

### Three Versions Available

**1. Final Optimized Version (Recommended ⭐)** - [scrape-justdial-final.js](scrape-justdial-final.js)
- Auto-scrolls to load lazy content
- Attempts to reveal hidden phone numbers
- Takes screenshots for debugging
- Best data extraction with smart cleaning
- **This is now the default version**

**2. Basic Puppeteer Version** - [scrape-justdial.js](scrape-justdial.js)
- Standard Puppeteer implementation
- Good for simple extractions

**3. Lightweight Version** - [scrape-justdial-simple.js](scrape-justdial-simple.js)
- Uses axios + cheerio (no browser needed)
- Fastest but may miss dynamic content

### Basic Usage

Run the recommended version:
```bash
npm start
```

Or run specific versions:
```bash
# Final optimized (recommended)
node scrape-justdial-final.js

# Basic Puppeteer
node scrape-justdial.js

# Lightweight
node scrape-justdial-simple.js
```

### Output

The script will:
1. Navigate to the JustDial page
2. Scroll and load all dynamic content
3. Attempt to reveal hidden information
4. Extract all available business details
5. Display the results in the console
6. Save the data to `business-details.json`
7. **Save the data to `business-details.xlsx` (Excel format)**
8. Save a screenshot to `page-screenshot.png` (final version only)

**Output Files:**
- `business-details.json` - Raw JSON data
- `business-details.xlsx` - Excel spreadsheet with formatted columns
- `page-screenshot.png` - Screenshot for verification

### Customize the URL

To scrape a different business page, edit the `CONFIG.url` in [scrape-justdial.js](scrape-justdial.js):

```javascript
const CONFIG = {
  url: 'YOUR_JUSTDIAL_URL_HERE',
  outputFile: 'business-details.json',
  waitTimeout: 10000
};
```

### Example Output

```json
{
  "businessName": "Go Green Industries",
  "address": "Opposite Vaiking Industries, SIDCO Industrial Estate",
  "locality": "Coimbatore",
  "pincode": "641021",
  "phoneNumbers": ["9876543210"],
  "rating": "4.9",
  "totalReviews": "16",
  "category": "UPVC Window Manufacturers",
  "services": ["UPVC Windows", "Aluminum Doors", "Paper Bags"],
  "timings": "Mon-Sat: 9:00 AM - 8:00 PM, Sun: Closed",
  "paymentMethods": ["Cash", "UPI", "Card"],
  "scrapedAt": "2025-12-25T10:30:00.000Z",
  "sourceUrl": "https://www.justdial.com/..."
}
```

## Requirements

- Node.js 14.x or higher
- Internet connection

## Notes

- The script uses Puppeteer to handle dynamic content loading
- First run may take longer as Puppeteer downloads Chromium
- Scraping should be done responsibly and in compliance with JustDial's terms of service
- Some fields may be empty if the information is not available on the page

## Troubleshooting

### Puppeteer installation issues

If you encounter issues installing Puppeteer, try:
```bash
npm install puppeteer --ignore-scripts
```

### Timeout errors

Increase the `waitTimeout` value in the CONFIG object if the page takes longer to load.

## Legal Disclaimer

This script is for educational purposes only. Make sure to:
- Review and comply with JustDial's Terms of Service
- Use the data responsibly
- Respect rate limits and don't overload their servers
- Consider using their official API if available
