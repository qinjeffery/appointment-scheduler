# Appointment Book

A simple appointment scheduler for hair stylists and barbers. I made it for my mom and other older adults who want an easy way to keep track of hair appointments. The interface uses large text, clear buttons, and a straightforward calendar to make everyday scheduling easier to read and use.

**[Try the live Appointment Book](https://qinjeffery-appointment-scheduler.vercel.app/)**

## Features

- Browse appointments by month or day.
- Add a client name, appointment time, services, and number of people.
- Choose services such as haircuts, color, perms, shampoo, and styling.
- Edit or delete appointments and see upcoming bookings.
- Export appointments to a JSON file and import a saved copy.
- Use the responsive layout on phones and computers.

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
