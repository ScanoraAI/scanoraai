(async function() {
    const fs = await import('fs');
    const logPath = '/home/zfr6rwssd45a/repositories/scanoraai/crash.txt';
    
    // -- THE NUCLEAR SSL KILL-SWITCH --
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
    process.env.NODE_ENV = 'development';
    
    process.chdir('/home/zfr6rwssd45a/repositories/scanoraai');
    
    fs.writeFileSync(logPath, "--- BOOT SEQUENCE INITIATED (GIT FOLDER) ---\n");
    fs.appendFileSync(logPath, "Working directory locked to: " + process.cwd() + "\n");
    
    const originalError = console.error;
    console.error = function(...args) {
        fs.appendFileSync(logPath, "\nHIDDEN SERVER ERROR: " + args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : a).join(" "));
        originalError.apply(console, args);
    };
    
    process.on('uncaughtException', (err) => {
        fs.appendFileSync(logPath, "\nFATAL CRASH: " + (err.stack || err));
    });
    process.on('unhandledRejection', (reason) => {
        fs.appendFileSync(logPath, "\nPROMISE REJECTION: " + (reason.stack || reason));
    });

    try {
        process.loadEnvFile('/home/zfr6rwssd45a/repositories/scanoraai/.env');
    } catch(e) {
        fs.appendFileSync(logPath, "\nENV LOAD FAILED: " + (e.stack || e));
    }

    process.env.PORT = process.env.PORT || 3000;
    process.env.HOST = '0.0.0.0';

    try {
        await import('/home/zfr6rwssd45a/repositories/scanoraai/dist/server.bundle.mjs');
        fs.appendFileSync(logPath, "Success: Bundle running!\n");
    } catch(e) {
        fs.appendFileSync(logPath, "\nBUNDLE IMPORT FAILED: " + (e.stack || e));
    }
})();