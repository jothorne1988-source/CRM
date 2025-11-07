# HelioFlow Solar CRM

A single-page solar sales CRM prototype that combines AI-assisted workflows, Google Maps-based layout planning, and WhatsApp outreach tools. The experience models a lightweight HubSpot-style pipeline for solar developers handling both residential and commercial projects.

## Features

- **Authentication demo** – switch between pre-seeded team roles and retain session data in `localStorage`.
- **Pipeline board** – manage opportunities across Sale, Design, Install, and Complete stages with segment filtering.
- **Solar array designer** – embed Google Maps satellite view with quick address lookup for sketching rooftop layouts.
- **AI co-pilot** – deterministic insight engine that summarizes pipeline health, generates follow-up copy, and delivers job briefs.
- **WhatsApp outreach** – pre-fill WhatsApp messages to site contacts for instant follow-up.
- **Commercial & domestic modes** – filter metrics and views by business segment to focus teams on the right jobs.

## Getting started

This project is pure HTML/CSS/JavaScript. To preview it locally, open `index.html` in a modern browser or use a simple static file server:

```bash
npx serve .
```

No build step is required.

## Demo credentials

Select a teammate from the dropdown and use the associated password:

| Name            | Role                    | Password   |
| --------------- | ----------------------- | ---------- |
| Alex Rivera     | Sales Director          | `sun123`   |
| Morgan Li       | Lead Designer           | `design123`|
| Jordan Brooks   | Install Project Manager | `install!` |

## Notes

- AI responses are generated locally and can be wired to a real LLM endpoint by swapping the `generateAIResponse` helper.
- Google Maps uses the public embed URL without an API key for demo purposes; replace it with an authenticated Maps Embed or JavaScript API for production.
- WhatsApp deep links will open the desktop or web client when the app runs in a full browser environment.
