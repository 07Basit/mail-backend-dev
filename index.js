// index.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import SibApiV3Sdk from "sib-api-v3-sdk";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Configure Brevo (SendinBlue) SDK
if (!process.env.BREVO_API_KEY) {
  console.warn("BREVO_API_KEY is not set - email sending will fail.");
}

console.log("BREVO_API_KEY present:", !!process.env.BREVO_API_KEY);

const defaultClient = SibApiV3Sdk.ApiClient.instance;
defaultClient.authentications["api-key"].apiKey = process.env.BREVO_API_KEY;
const emailApi = new SibApiV3Sdk.TransactionalEmailsApi();

/**
 * Helper: build the HTML body (keeps original styling)
 */
function buildHtmlBody({ name, businessName, email, contact, productInterest, message }) {
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; border-radius: 8px;">
      <h2 style="color: #4CAF50; text-align: center;">Fruits and Vegetable Inquiry</h2>
      <p>Dear Team,</p>
      <p>You have received a new inquiry from your website. Here are the details:</p>
      
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Name:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${name}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Business Name:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${businessName}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Email:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${email}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Contact No:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${contact}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Product Interest:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${productInterest || 'Not Provided'}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Message:</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${message ? message.replace(/\n/g, '<br>') : 'Not Provided'}</td>
        </tr>
      </table>
      
      <p>We appreciate your interest in our fresh fruits and vegetables. Please respond promptly to provide further details or discuss the inquiry.</p>
      
      <p style="text-align: center; color: #4CAF50;"><strong>Raiyan Global - Fresh & Organic Produce</strong></p>
      
      <hr>
      <p style="font-size: 12px; text-align: center; color: gray;">
        This message was sent via the contact form on our website. Please do not reply directly to this email.
      </p>
    </div>
  `;
}

app.post("/api/contact", async (req, res) => {
  const { name, businessName, email, contact, productInterest, message } = req.body;

  // Basic validation
  if (!name || !businessName || !email || !contact) {
    return res.status(400).json({ success: false, message: "Please provide all required fields" });
  }

  const htmlContent = buildHtmlBody({ name, businessName, email, contact, productInterest, message });

  // Build send payload for Brevo
  const sendPayload = {
    sender: { email: process.env.EMAIL_SENDER },            // verified sender in Brevo
    to: [{ email: process.env.EMAIL_RECEIVER }],            // recipient(s)
    subject: `New Inquiry from ${name} - ${businessName}`,
    htmlContent,
    replyTo: { email }                                      // lets recipient reply directly to the user
  };

  try {
    const response = await emailApi.sendTransacEmail(sendPayload);
    // Brevo returns a response - log id/status for debugging
    console.log("Brevo send response:", response);
    return res.status(200).json({ success: true, message: "Your message has been sent successfully!" });
  } catch (err) {
    // Detailed logging for debugging
    console.error("Brevo send error:", err);
    if (err && err.response && err.response.body) {
      console.error("Brevo response body:", JSON.stringify(err.response.body));
    }
    return res.status(500).json({ success: false, message: "Failed to send message. Please try again later." });
  }
});

app.get("/api/test", (req, res) => {
  res.status(200).json({ success: true, message: "API is working!" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
