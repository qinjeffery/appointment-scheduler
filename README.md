# Appointment Book

A simple appointment scheduler for hair stylists and barbers. I made it for my mom and other older adults who want an easy way to keep track of hair appointments. The interface uses large text, clear buttons, and a straightforward calendar to make everyday scheduling easier to read and use.

**[Try the live Appointment Book](https://qinjeffery-appointment-scheduler.vercel.app/)**

## Features

- **Monthly calendar** — Move between months and see dots on dates with appointments. Today is highlighted.
- **Daily schedule** — View a timeline from 9 AM to 7 PM with 15-minute booking slots. Move to the previous or next day using the date hints or navigation buttons.
- **Simple booking form** — Enter a client name, select one or more services (haircut, color, perm, shampoo, or styling), and choose 1, 2, 3, or 4+ people.
- **Appointment cards** — See the client name and selected services on color-coded blocks. Select a block to edit or delete the booking.
- **Upcoming appointments** — See future bookings grouped by date on the calendar screen, with Chinese date headings. Select a booking to open its day in the schedule.
- **Large, readable interface** — Large headings, clear controls, and a responsive layout make the schedule easier to use on phones and computers.
- **Local saving and backups** — Appointments are saved in the browser. Use the settings menu to export a JSON backup, import a saved file, or delete all appointments.

## Getting started

This is a plain HTML, CSS, and JavaScript app. No build step or package installation is required.

1. Download or clone this repository.
2. Open a terminal in the project folder.
3. Start a local web server with `python3 -m http.server 8000`.
4. Open [http://localhost:8000](http://localhost:8000) in your browser.

## Using the appointment book

1. Select a day on the calendar.
2. Select an available time to add an appointment.
3. Enter the client's name, choose services and the number of people, then select **Save Appointment**.
4. Select an existing appointment to edit or delete it. Use the day navigation buttons to move between days.

The settings menu in the calendar provides **Export**, **Import**, and **Delete all**. Export a copy before importing a file or clearing appointments. Import replaces the appointments currently stored in the browser.

## Data storage

Appointments are saved in the browser's local storage. They are specific to that browser and site address and do not automatically sync across devices. Clearing browser data can remove them. Export a backup to keep a separate copy, and store it somewhere private because it may contain client names.

## Project files

- `index.html` contains the page structure.
- `style.css` contains the layout and styling.
- `app.js` contains the calendar and appointment interactions.
- `manifest.json` and `icon.png` provide app metadata and an icon.
