const nodemailer = require("nodemailer");

const smtpPort = Number(process.env.SMTP_PORT) || 587;

// Create a generic transporter (Replace with actual SMTP credentials globally as needed)
// For local testing, this will just print the email to the console if it fails to bind.
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: smtpPort,
    secure: smtpPort === 465, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER || "dummy@gmail.com",
        pass: process.env.SMTP_PASS || "dummypass"
    }
});

/**
 * Dispatch an email via SMTP when configured, logging any error with context
 * while preserving the console fallback.
 */
const dispatchMail = async (mailOptions, failureMessage) => {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return;
    }

    try {
        await transporter.sendMail(mailOptions);
    } catch (error) {
        console.error(`${failureMessage}:`, error.message);
    }
};

const sendOTP = async (email, otp) => {
    // Console fallback mechanism - crucial so the user can literally "see" the OTP in the terminal
    // even if they haven't explicitly set up an app password for Gmail yet!
    console.log(`\n================================`);
    console.log(`🔔 NEW EMAIL INTERCEPTED`);
    console.log(`To: ${email}`);
    console.log(`Subject: Verify Your Campus Search AI Account`);
    console.log(`Body: Your OTP is: ${otp}\n(It expires in 10 minutes)`);
    console.log(`================================\n`);

    await dispatchMail(
        {
            from: `"Campus Search AI" <${process.env.SMTP_USER}>`,
            to: email,
            subject: "Verify Your Campus Search AI Account",
            html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                        <h2 style="color: #4f46e5;">Welcome to Campus Search AI</h2>
                        <p>You recently registered for an account. Please use the following One-Time Password sequence to verify your identity.</p>
                        
                        <div style="background: #f1f5f9; padding: 20px; font-size: 24px; font-weight: bold; letter-spacing: 5px; text-align: center; border-radius: 8px;">
                            ${otp}
                        </div>
                        
                        <p style="color: #64748b; font-size: 12px; margin-top: 20px;">This OTP will physically expire in 10 minutes.</p>
                    </div>
                `
        },
        "Mail dispatch failed. Continuing with console fallback"
    );
};

const sendResolutionReport = async (email, itemName, itemType, status) => {
    console.log(`\n================================`);
    console.log(`🔔 CASE DISPATCH REPORT INTERCEPTED`);
    console.log(`To: ${email}`);
    console.log(`Subject: Campus Search AI Case Status Update - ${itemName}`);
    console.log(`Body: Your report for a ${itemType} item '${itemName}' has been marked as ${status.toUpperCase()}.`);
    console.log(`================================\n`);

    await dispatchMail(
        {
            from: `"Campus Search AI" <${process.env.SMTP_USER}>`,
            to: email,
            subject: `Campus Search AI Case Status Update - ${itemName}`,
            html: `
                    <div style="font-family: 'Playfair Display', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
                        <h2 style="color: ${status === 'resolved' ? '#10b981' : '#f43f5e'};">Case ${status.toUpperCase()}</h2>
                        <p>Hello,</p>
                        <p>This is an automated notification from the Campus Search AI engine. The status for your reported ${itemType} item has been updated.</p>
                        
                        <div style="background: #f8fafc; padding: 20px; margin: 20px 0; border-left: 4px solid ${status === 'resolved' ? '#10b981' : '#f43f5e'};">
                            <strong>Item:</strong> ${itemName}<br/>
                            <strong>New Status:</strong> ${status.toUpperCase()}
                        </div>
                        
                        <p style="color: #64748b; font-size: 14px;">If this item was successfully recovered, we are glad we could help! If this was dismissed or closed unexpectedly, please review your dashboard or contact administration.</p>
                        <p style="text-align: center; margin-top: 30px; font-size: 12px; color: #94a3b8;">Campus Search AI Telemetry System © 2026</p>
                    </div>
                `
        },
        "Mail dispatch failed. Continuing with console fallback"
    );
};

const sendMatchHandoffEmail = async (lostData, foundData) => {
    const emails = [lostData.email, foundData.email].filter(Boolean);
    const lockerText = foundData.lockerNumber
        ? `Shelf / Locker #${foundData.lockerNumber} (Lost & Found Room)`
        : "Pending shelf drop-off at Lost & Found Room";

    console.log(`\n================================`);
    console.log(`🤝 MATCH CONFIRMATION & HANDOFF PROTOCOL`);
    console.log(`To: ${emails.join(", ")}`);
    console.log(`Subject: Campus Search AI - Official Match Handshake!`);
    console.log(`Body: A confirmed match has been established between '${lostData.itemName}' and '${foundData.itemName}'. Storage: ${lockerText}.`);
    console.log(`================================\n`);

    await dispatchMail(
        {
            from: `"Campus Search AI" <${process.env.SMTP_USER}>`,
            to: emails,
            subject: `Campus Search AI - Official Match Handshake!`,
            html: `
                    <div style="font-family: 'Playfair Display', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
                        <h2 style="color: #064e3b; text-align: center;">System Match Confirmed!</h2>
                        <p>Hello,</p>
                        <p>Our semantic AI engine and verification workflow have confirmed a match between two active reports.</p>

                        ${foundData.lockerNumber ? `
                        <div style="background: #ecfdf5; border: 2px solid #064e3b; border-radius: 10px; padding: 16px; margin: 18px 0; text-align: center;">
                            <div style="font-size: 11px; font-weight: bold; letter-spacing: 1.5px; text-transform: uppercase; color: #065f46;">Pickup Location — Lost &amp; Found Room</div>
                            <div style="font-size: 24px; font-weight: 800; color: #064e3b; margin-top: 4px;">Shelf / Locker #${foundData.lockerNumber}</div>
                            ${foundData.foundCode ? `<div style="font-size: 12px; color: #047857; margin-top: 4px;">Found Item ID: <strong>${foundData.foundCode}</strong></div>` : ""}
                        </div>
                        ` : ""}
                        
                        <div style="background: #f8fafc; padding: 20px; margin: 20px 0; border-left: 4px solid #064e3b;">
                            <h3 style="margin-top: 0; color: #334155;">Lost Report Details</h3>
                            <strong>Item:</strong> ${lostData.itemName}<br/>
                            <strong>Reporter Contact:</strong> ${lostData.email}
                            
                            <hr style="border: 0; border-top: 1px solid #cbd5e1; margin: 15px 0;" />
                            
                            <h3 style="margin-top: 0; color: #334155;">Found Report Details</h3>
                            <strong>Item:</strong> ${foundData.itemName}<br/>
                            ${foundData.foundCode ? `<strong>Found Item ID:</strong> ${foundData.foundCode}<br/>` : ""}
                            <strong>Storage Shelf:</strong> ${lockerText}<br/>
                            <strong>Reporter Contact:</strong> ${foundData.email}
                        </div>
                        
                        <p style="color: #64748b; font-size: 14px;">${foundData.lockerNumber
                            ? `You can collect the item from <strong>Shelf / Locker #${foundData.lockerNumber}</strong> in the Lost &amp; Found Room, or reach out using the contact details above.`
                            : "Both parties receive this email. Please use the contact details provided above (or check for locker placement updates) to arrange recovery."
                        }</p>
                        <p style="text-align: center; margin-top: 30px; font-size: 12px; color: #94a3b8;">Campus Search AI Telemetry System © 2026</p>
                    </div>
                `
        },
        "Handoff mail dispatch failed. Continuing with console fallback"
    );
};

const sendPasswordResetOTP = async (email, otp) => {
    console.log(`\n================================`);
    console.log(`🔑 PASSWORD RESET OTP INTERCEPTED`);
    console.log(`To: ${email}`);
    console.log(`Subject: Reset Your Campus Search AI Password`);
    console.log(`Body: Your password reset OTP is: ${otp}\n(It expires in 10 minutes)`);
    console.log(`================================\n`);

    await dispatchMail(
        {
            from: `"Campus Search AI" <${process.env.SMTP_USER}>`,
            to: email,
            subject: "Reset Your Campus Search AI Password",
            html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
                        <h2 style="color: #4f46e5;">Password Reset Request</h2>
                        <p>We received a request to reset your Campus Search AI account password. Use the One-Time Password below to proceed. If you did not request this, you can safely ignore this email.</p>

                        <div style="background: #f1f5f9; padding: 20px; font-size: 28px; font-weight: bold; letter-spacing: 8px; text-align: center; border-radius: 8px; margin: 24px 0;">
                            ${otp}
                        </div>

                        <p style="color: #64748b; font-size: 13px;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
                        <p style="text-align: center; margin-top: 30px; font-size: 12px; color: #94a3b8;">Campus Search AI © 2026</p>
                    </div>
                `
        },
        "Password reset mail dispatch failed. OTP logged to console"
    );
};

const sendAIMatchAlertEmail = async (email, lostItemName, foundItemName, score, options = {}) => {
    const { lockerNumber = null, foundCode = null } = options;
    const percentage = Math.round(score * 100);
    const lockerText = lockerNumber
        ? `Shelf / Locker #${lockerNumber} (Lost & Found Room)`
        : "Not yet placed on a locker shelf";

    console.log(`\n================================`);
    console.log(`🤖 AI MATCH ALERT INTERCEPTED`);
    console.log(`To: ${email}`);
    console.log(`Subject: Campus Search AI - Potential Match Found! (${percentage}%)`);
    console.log(`Body: We found a potential match for '${lostItemName}'. Storage: ${lockerText}.`);
    console.log(`================================\n`);

    await dispatchMail(
        {
            from: `"Campus Search AI" <${process.env.SMTP_USER}>`,
            to: email,
            subject: lockerNumber
                ? `Match Found for ${lostItemName} (${percentage}%) — Locker #${lockerNumber}`
                : `High Probability Match for your ${lostItemName} (${percentage}%)`,
            html: `
                    <div style="font-family: 'Playfair Display', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
                        <h2 style="color: #064e3b; text-align: center;">Potential Match Detected</h2>
                        <p>Hello,</p>
                        <p>Our multimodal AI engine discovered a <strong>${percentage}% similar</strong> found item that closely matches your missing item report.</p>

                        ${lockerNumber ? `
                        <div style="background: #ecfdf5; border: 2px solid #064e3b; border-radius: 10px; padding: 16px; margin: 18px 0; text-align: center;">
                            <div style="font-size: 11px; font-weight: bold; letter-spacing: 1.5px; text-transform: uppercase; color: #065f46;">Lost &amp; Found Room Shelf Location</div>
                            <div style="font-size: 24px; font-weight: 800; color: #064e3b; margin-top: 4px;">Shelf / Locker #${lockerNumber}</div>
                            ${foundCode ? `<div style="font-size: 12px; color: #047857; margin-top: 4px;">Found Item ID: <strong>${foundCode}</strong></div>` : ""}
                        </div>
                        ` : ""}
                        
                        <div style="background: #f8fafc; padding: 20px; margin: 20px 0; border-left: 4px solid #064e3b;">
                            <strong>Your Lost Item:</strong> ${lostItemName}<br/>
                            <strong>Matched Found Item:</strong> ${foundItemName}<br/>
                            ${foundCode ? `<strong>Found Item ID:</strong> ${foundCode}<br/>` : ""}
                            <strong>Shelf / Locker:</strong> ${lockerText}<br/>
                            <strong>Confidence Score:</strong> ${percentage}%
                        </div>
                        
                        <p style="color: #64748b; font-size: 14px;">${lockerNumber
                            ? `Please review the match on your dashboard and head to <strong>Shelf / Locker #${lockerNumber}</strong> in the Lost &amp; Found Room to verify and claim your item.`
                            : "Please log in to your Campus Search AI Dashboard to review the image, location, and similarity breakdown."
                        }</p>
                        
                        <a href="${process.env.FRONTEND_URL || "http://localhost:5173"}/matches" style="display:inline-block; padding: 12px 24px; background-color: #064e3b; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 15px;">Review Matches</a>

                        <p style="text-align: center; margin-top: 40px; font-size: 12px; color: #94a3b8;">Campus Search AI Telemetry System © 2026</p>
                    </div>
                `
        },
        "AI Match mail dispatch failed. Continuing with console fallback"
    );
};

const sendLockerPlacementEmail = async (email, { lostItemName, foundItemName, lockerNumber, foundCode, score }) => {
    const percentage = score ? Math.round(score * 100) : null;
    console.log(`\n================================`);
    console.log(`🗄️ LOCKER SHELF ALERT INTERCEPTED`);
    console.log(`To: ${email}`);
    console.log(`Subject: Your Matched Item Placed in Shelf / Locker #${lockerNumber}`);
    console.log(`Body: '${foundItemName}' matched to your lost '${lostItemName}' is now in Shelf / Locker #${lockerNumber}.`);
    console.log(`================================\n`);

    await dispatchMail(
        {
            from: `"Campus Search AI" <${process.env.SMTP_USER}>`,
            to: email,
            subject: `Item Ready in Shelf / Locker #${lockerNumber} — ${lostItemName}`,
            html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
                        <h2 style="color: #064e3b; text-align: center;">Your Matched Item Is in a Locker</h2>
                        <p>Hello,</p>
                        <p>A found item matching your lost report has just been checked into the Lost &amp; Found Room and placed on a shelf:</p>

                        <div style="background: #ecfdf5; border: 2px solid #064e3b; border-radius: 10px; padding: 18px; margin: 18px 0; text-align: center;">
                            <div style="font-size: 11px; font-weight: bold; letter-spacing: 1.5px; text-transform: uppercase; color: #065f46;">Lost &amp; Found Room</div>
                            <div style="font-size: 28px; font-weight: 800; color: #064e3b; margin-top: 4px;">Shelf / Locker #${lockerNumber}</div>
                            ${foundCode ? `<div style="font-size: 12px; color: #047857; margin-top: 4px;">Found Item ID: <strong>${foundCode}</strong></div>` : ""}
                        </div>

                        <div style="background: #f8fafc; padding: 16px; margin: 18px 0; border-left: 4px solid #064e3b;">
                            <strong>Your Lost Report:</strong> ${lostItemName}<br/>
                            <strong>Matched Found Item:</strong> ${foundItemName}<br/>
                            ${percentage !== null ? `<strong>AI Match Confidence:</strong> ${percentage}%<br/>` : ""}
                            <strong>Shelf Location:</strong> Locker #${lockerNumber} (of 100)
                        </div>

                        <p style="color: #64748b; font-size: 14px;">Visit the Lost &amp; Found Room and check <strong>Shelf / Locker #${lockerNumber}</strong> to confirm and collect your item.</p>

                        <a href="${process.env.FRONTEND_URL || "http://localhost:5173"}/matches" style="display:inline-block; padding: 12px 24px; background-color: #064e3b; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 12px;">View Match Details</a>
                        <p style="text-align: center; margin-top: 32px; font-size: 12px; color: #94a3b8;">Campus Search AI © 2026</p>
                    </div>
                `
        },
        "Locker placement mail dispatch failed. Continuing with console fallback"
    );
};

module.exports = {
    sendOTP,
    sendResolutionReport,
    sendMatchHandoffEmail,
    sendPasswordResetOTP,
    sendAIMatchAlertEmail,
    sendLockerPlacementEmail
};
