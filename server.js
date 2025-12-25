/**
 * Express Server for JustDial Scraper Admin Panel
 * Connects the UI to the scraping backend
 */

const express = require('express');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs').promises;

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

// Store active scraping sessions
const activeSessions = new Map();

/**
 * API endpoint to run the scraper
 */
app.post('/api/scrape', async (req, res) => {
    const { features, mode, url } = req.body;

    console.log('📥 Scraping request received:');
    console.log('  Features:', features);
    console.log('  Mode:', mode);
    console.log('  URL:', url);

    const sessionId = Date.now().toString();
    const startTime = new Date();

    try {
        // Validate request
        if (!features || features.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please select at least one feature'
            });
        }

        // Update CONFIG in the scraper if URL is provided
        if (url) {
            await updateScraperConfig(url, mode);
        }

        // Run the scraper
        console.log('🚀 Starting scraper...');

        const scraperProcess = spawn('node', ['scrape-justdial-final.js'], {
            cwd: __dirname
        });

        let output = '';
        let errorOutput = '';

        // Collect stdout
        scraperProcess.stdout.on('data', (data) => {
            const text = data.toString();
            output += text;
            console.log(text);
        });

        // Collect stderr
        scraperProcess.stderr.on('data', (data) => {
            const text = data.toString();
            errorOutput += text;
            console.error(text);
        });

        // Wait for completion
        scraperProcess.on('close', async (code) => {
            const endTime = new Date();
            const duration = ((endTime - startTime) / 1000).toFixed(1);

            if (code === 0) {
                // Success - read the results
                try {
                    const jsonData = await fs.readFile('business-details.json', 'utf-8');
                    const results = JSON.parse(jsonData);

                    console.log('✅ Scraping completed successfully');

                    res.json({
                        success: true,
                        recordsScraped: results.phoneNumbers?.length || 1,
                        duration: duration,
                        startTime: startTime.toISOString(),
                        endTime: endTime.toISOString(),
                        data: results,
                        message: 'Scraping completed successfully'
                    });
                } catch (error) {
                    console.error('❌ Error reading results:', error);
                    res.status(500).json({
                        success: false,
                        message: 'Scraping completed but failed to read results',
                        error: error.message
                    });
                }
            } else {
                // Failure
                console.error('❌ Scraping failed with code:', code);
                res.status(500).json({
                    success: false,
                    message: 'Scraping failed',
                    error: errorOutput || 'Unknown error occurred',
                    duration: duration
                });
            }
        });

        // Handle process errors
        scraperProcess.on('error', (error) => {
            console.error('❌ Failed to start scraper:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to start scraper',
                error: error.message
            });
        });

    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

/**
 * Update scraper configuration
 */
async function updateScraperConfig(url, mode) {
    try {
        let scraperCode = await fs.readFile('scrape-justdial-final.js', 'utf-8');

        // Update URL in CONFIG
        scraperCode = scraperCode.replace(
            /url: ['"].*?['"]/,
            `url: '${url}'`
        );

        await fs.writeFile('scrape-justdial-final.js', scraperCode, 'utf-8');
        console.log('✅ Scraper config updated');
    } catch (error) {
        console.error('⚠️ Failed to update scraper config:', error);
    }
}

/**
 * Get scraping status
 */
app.get('/api/status', (req, res) => {
    res.json({
        status: 'ready',
        activeSessions: activeSessions.size
    });
});

/**
 * Serve admin panel
 */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin-panel.html'));
});

/**
 * Get available output files
 */
app.get('/api/files', async (req, res) => {
    try {
        const files = {
            json: await fileExists('business-details.json'),
            excel: await fileExists('business-details.xlsx'),
            screenshot: await fileExists('page-screenshot.png')
        };
        res.json(files);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Download output files
 */
app.get('/api/download/:type', (req, res) => {
    const { type } = req.params;

    const fileMap = {
        json: 'business-details.json',
        excel: 'business-details.xlsx',
        screenshot: 'page-screenshot.png'
    };

    const filename = fileMap[type];
    if (!filename) {
        return res.status(404).json({ error: 'Invalid file type' });
    }

    res.download(path.join(__dirname, filename));
});

/**
 * Helper: Check if file exists
 */
async function fileExists(filename) {
    try {
        await fs.access(filename);
        return true;
    } catch {
        return false;
    }
}

/**
 * Error handling middleware
 */
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error.message
    });
});

/**
 * Start server
 */
app.listen(PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 JustDial Scraper Server Started!');
    console.log('='.repeat(60));
    console.log(`📊 Admin Panel: http://localhost:${PORT}`);
    console.log(`🔧 API Endpoint: http://localhost:${PORT}/api/scrape`);
    console.log(`📁 File Download: http://localhost:${PORT}/api/download/:type`);
    console.log('='.repeat(60) + '\n');
    console.log('✅ Server is ready to accept scraping requests');
    console.log('💡 Open the admin panel in your browser to get started\n');
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n🛑 Shutting down server...');
    process.exit(0);
});

module.exports = app;
