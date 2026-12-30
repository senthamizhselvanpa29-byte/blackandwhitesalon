# Owner guide

## Set up the salon

1. Open **/admin**, sign in, and use **Website**. Check the call number, address, homepage photograph and both languages. The number on Maps is 8098849050. Only fill in the separate WhatsApp field after verifying that the number receives salon bookings. Use 10 digits without +91. Save changes.
2. Under **Services**, open each service. Enter the price in rupees and the time including cleanup in minutes. Leave unknown values blank. Add a description and an approved photograph. Select **Show on website** only when ready. A zero price means free.
3. Under **Team**, add each stylist's display name, normal workdays, working hours and skills. Customers see the staff names. Avoid personal details.
4. In **Schedule**, verify operating hours, regular closures, holidays, blocks and the number of available chairs. Times are in India. The initial interval is 15 minutes and minimum notice is 60 minutes. Change them to match the salon's rules. A block can apply to an individual or to the whole shop. Check existing appointments before changing hours. Schedule changes do not automatically cancel any visits.
5. Choose **Save changes** and refresh the customer page to check it. Avoid editing settings in two windows at once.
6. Under **Wedding packages**, select **Add 7 suggested packages as hidden drafts**. Edit the inclusions and both descriptions. Verify price, duration, products, makeup type, trials, venue service, travel, advance and cancellation terms before enabling a package. Add approved pictures. Comparison appears when two or more packages are visible together.
7. In **Photos**, upload a JPEG, PNG or WebP up to 4 MB. Add both captions. A matching after photo enables the slider in the full-screen viewer. Tick Instagram entries for online display only with permission from the creator and the people pictured. Untick and save to withdraw a post. Keep originals somewhere private.
8. Use **Offers** for a percentage discount across the menu through a chosen visit date. Clear the end date to stop it. Check the English and Tamil previews.

## Handle requests

- **Appointments → Enquiries** shows customers waiting for an answer. Check it during shop hours. The open dashboard refreshes appointments every 30 seconds. There are no automatic staff alerts.
- **Request received** means a customer asked about a date. The shop can call to discuss the price and time. The site enables exact slots after chairs, qualified staff and service durations are set. Until then it cannot confirm a specific appointment.
- A timed request holds capacity for 15 minutes. Open the appointment and choose **Confirm** before it expires. An expired request needs a new time. No customer sees a confirmed visit before staff confirmation.
- The tracking link reflects the decision. No advance is collected.

## WhatsApp alerts

Open **Admin → WhatsApp** to see the current status, sample messages and the exact template text. Until a sender is connected, customers can use **Share request on WhatsApp**. After confirming a visit, open the confirmed row under **Upcoming**. For a customer who opted in, use **Open confirmation in WhatsApp** and tap Send. The Website tab's WhatsApp field is a separate chat link.

For automatic alerts, connect a [WhatsApp Business Platform sender](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview) distinct from the receiving owner number. Submit the templates in [WhatsApp Manager](https://business.facebook.com/wa/manage/message-templates/). The owner template uses reference, service and date. The customer template adds the confirmed time in India. Obtain the owner's permission and check [Meta's pricing](https://business.whatsapp.com/products/platform-pricing) before activation.

1. Approve the English (US) templates `rbw_new_booking` and `rbw_appointment_confirmed` with numbered body parameters. For Tamil, approve the Tamil translation of the confirmation under the same name.
2. Add the sender's `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_ACCESS_TOKEN` as Vercel production secrets. Use a system user token with WhatsApp messaging permission. Never paste credentials into GitHub or chat. Owner alerts default to +91 8098849050. Only set `WHATSAPP_OWNER_NUMBER` to a verified replacement, using 91 followed by ten digits.
3. Set `WHATSAPP_ENABLED=true` and redeploy. Set `WHATSAPP_TAMIL_ENABLED=true` only after the Tamil translation is approved. Disable automatic sending by setting `WHATSAPP_ENABLED=false` and redeploying.
4. Verify with a consenting test customer. A saved request queues the owner alert. Confirming or changing the visit time queues the customer alert only if that customer opted in. Use **Stop WhatsApp updates** on a request to withdraw permission. Old bookings are never backfilled.
5. **Accepted by WhatsApp** means Meta accepted the API request. It does not confirm handset delivery. If status is unverified, check the conversation before messaging again. The website does not read replies. The dashboard and tracking link continue working if messaging fails.
- A private tracking link lets the customer check status, cancel or request a new time. Changing a confirmed appointment from the customer page releases the original time and needs new confirmation. Keep the link private. Staff can use **Reschedule** for an agreed time.
- A confirmed visitor can save a calendar file with a one-hour reminder. Calendar settings affect alerts. Re-import a changed appointment and remove cancelled entries. **Log phone reminder** records that a call was made. It does not make a call.
- Mark finished visits completed. The amount shown is based on recorded estimates, not payments. Choose a filter and **Export CSV** for Excel. Store exports securely. Use **Sign out** on a shared computer.

## தமிழில் சுருக்கம்

**Website** பகுதியில் அழைப்பு எண்ணைச் சரிபார்க்கவும். முன்பதிவுக்கான WhatsApp எண் உறுதியான பிறகே அதைச் சேர்க்கவும். **Services** பகுதியில் விலை, நேரம், **Team** பகுதியில் பணியாளர் விவரம், **Schedule** பகுதியில் வேலை நேரம், விடுமுறை, நாற்காலிகளின் எண்ணிக்கை ஆகியவற்றைச் சேர்த்து **Save changes** அழுத்தவும்.

**Appointments → Enquiries** பகுதியில் புதிய கோரிக்கைகளைப் பார்க்கவும். குறிப்பிட்ட நேரம் 15 நிமிடங்கள் மட்டுமே ஒதுக்கப்படும். வாடிக்கையாளரிடம் பேசி **Confirm** அழுத்தவும். வாடிக்கையாளரின் அனுமதி பெற்ற படங்களை மட்டும் இணையத்தில் வெளியிடவும். பயன்படுத்தி முடித்ததும் **Sign out** அழுத்தவும்.
