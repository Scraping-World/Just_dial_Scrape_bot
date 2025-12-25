# Excel Export Feature

## Overview

The JustDial scraper now saves data in **Excel (.xlsx) format** in addition to JSON. This makes it easy to:
- Open in Microsoft Excel, Google Sheets, or LibreOffice
- Share with team members
- Analyze data using spreadsheet formulas
- Import into databases

## Output File

After running the scraper, you'll get:
- **business-details.xlsx** - Excel spreadsheet with all business information

## Excel File Structure

The Excel file contains one worksheet named "Business Details" with the following columns:

### Basic Information
| Column Name | Description |
|------------|-------------|
| Business Name | Name of the business |
| Address | Full address |
| Locality | Area/locality |
| City | City name |
| State | State name |
| Pincode | Postal code |

### Contact Information
| Column Name | Description |
|------------|-------------|
| Email | Email address |
| Website | Website URL |
| Phone Numbers | All phone numbers (comma-separated) |
| Phone 1 | First phone number |
| Phone 2 | Second phone number |
| Phone 3 | Third phone number |
| Phone 4 | Fourth phone number |
| Phone 5 | Fifth phone number |

### Business Details
| Column Name | Description |
|------------|-------------|
| Category | Business category |
| Services | Services offered (comma-separated) |
| Rating | Customer rating |
| Total Reviews | Number of reviews |
| Timings | Operating hours |

### Additional Information
| Column Name | Description |
|------------|-------------|
| GSTIN | Tax registration number |
| Year Established | Year business was established |
| About | Business description |
| Payment Methods | Accepted payment methods (comma-separated) |

### Social Media
| Column Name | Description |
|------------|-------------|
| Facebook | Facebook page URL |
| Instagram | Instagram profile URL |
| LinkedIn | LinkedIn profile URL |
| Twitter | Twitter profile URL |
| YouTube | YouTube channel URL |

### Metadata
| Column Name | Description |
|------------|-------------|
| Scraped At | Timestamp when data was scraped |
| Source URL | Original JustDial page URL |

## Example

When you run:
```bash
npm start
```

You'll see:
```
✅ Data saved to: business-details.json
✅ Excel file saved to: business-details.xlsx
```

## Opening the Excel File

### On macOS:
```bash
open business-details.xlsx
```

### On Windows:
```bash
start business-details.xlsx
```

### On Linux:
```bash
xdg-open business-details.xlsx
```

Or simply double-click the file to open it in your default spreadsheet application.

## Column Features

- **Auto-sized columns**: Important columns are pre-sized for easy reading
- **Header row**: First row contains column names
- **Phone numbers**:
  - All numbers in one column (comma-separated)
  - First 5 numbers in individual columns for easy access
- **Array data**: Services and payment methods are comma-separated for easy reading

## Scraping Multiple Businesses

If you scrape multiple businesses, each run will **overwrite** the Excel file. To keep multiple businesses:

### Option 1: Rename files after each scrape
```bash
npm start
mv business-details.xlsx business-1.xlsx

# Change URL and run again
npm start
mv business-details.xlsx business-2.xlsx
```

### Option 2: Modify the script
Edit [scrape-justdial-final.js](scrape-justdial-final.js:14) and change:
```javascript
excelFile: 'business-details.xlsx',
```

To include a timestamp or business name:
```javascript
excelFile: `business-${Date.now()}.xlsx`,
```

## Excel vs JSON

| Format | Best For |
|--------|----------|
| **Excel (.xlsx)** | Human reading, sharing, quick analysis |
| **JSON** | Programming, automation, data processing |

Both files contain the same data, just in different formats.

## Importing to Other Tools

### Google Sheets
1. Open Google Sheets
2. File → Import
3. Upload the .xlsx file

### Database (MySQL, PostgreSQL)
Use tools like:
- phpMyAdmin (Excel import)
- SQL import wizards
- Custom scripts to read Excel

### Python/Pandas
```python
import pandas as pd
df = pd.read_excel('business-details.xlsx')
print(df.head())
```

### R
```r
library(readxl)
data <- read_excel("business-details.xlsx")
View(data)
```

## Customizing Excel Output

To customize what columns are included or their order, edit the `saveToExcel()` function in [scrape-justdial-final.js](scrape-justdial-final.js:23).

For example, to add a custom column:
```javascript
const flatData = {
  'Business Name': data.businessName || '',
  'My Custom Field': 'Custom Value',
  // ... rest of the columns
};
```

## Troubleshooting

### Excel file not created
- Check console for errors
- Ensure the xlsx package is installed: `npm install`
- Check file permissions in the directory

### Excel file is empty
- The scraper may have failed to extract data
- Check the JSON file to see if data was extracted
- Review the screenshot to verify page content

### Can't open Excel file
- Ensure you have Excel, Google Sheets, or LibreOffice installed
- Try opening in a different spreadsheet application
- Check if the file is corrupted (size should be > 10KB)

## Summary

✅ Automatic Excel export with every scrape
✅ Human-readable format
✅ Easy to share and analyze
✅ Compatible with all major spreadsheet apps
✅ Preserves all scraped data

---

**Note:** The Excel file is generated automatically - you don't need to do anything special to enable it!
