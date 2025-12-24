const functions = require("firebase-functions");
const admin = require("firebase-admin");
const sgMail = require("@sendgrid/mail");

admin.initializeApp();
const db = admin.firestore();

const SENDGRID_KEY = functions.config().sendgrid.key;
const SEND_FROM = functions.config().sendgrid.from;
sgMail.setApiKey(SENDGRID_KEY);

// Trigger when a farmer_verifications document is updated
exports.notifyApprovedFarmer = functions.firestore
  .document("farmer_verifications/{farmerId}")
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Only when status goes from pending -> approved
    if (before.status === "pending" && after.status === "approved") {
      const email = after.email;
      const farmerCode = after.farmerCode;

      if (!email || !farmerCode) {
        console.log("Missing email or farmerCode, skipping.");
        return null;
      }

      const msg = {
        to: email,
        from: SEND_FROM,
        subject: "Your Farmer ID for Agri Marketplace",
        text:
          `Dear ${after.fullName || "Farmer"},\n\n` +
          `Your verification is approved.\n` +
          `Your Farmer ID is: ${farmerCode}\n\n` +
          `Use this ID on the login page (Farmer role) along with your email and password.\n\n` +
          `Regards,\nAgri Marketplace Admin`,
      };

      await sgMail.send(msg);
      console.log("Email sent to", email);

      await change.after.ref.update({ notificationSent: true });
    }

    return null;
  });
