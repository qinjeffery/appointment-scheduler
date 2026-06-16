// 1. Grab the elements we need from the HTML
const calendarView = document.getElementById('calendar-view');
const formView = document.getElementById('form-view');
const backBtn = document.getElementById('back-btn');
const calendarContainer = document.getElementById('calendar-container');

const dailyView = document.getElementById('daily-view');
const dailyViewContent = document.getElementById('daily-view-content');
const dailyNavigationFooter = document.getElementById('daily-navigation-footer');
const dailyBackBtn = document.getElementById('daily-back-btn');
const dailyListContainer = document.getElementById('daily-list-container');
const dailyTitle = document.getElementById('daily-title');

const importMenuBtn = document.getElementById('import-menu-btn');
const exportMenuBtn = document.getElementById('export-menu-btn');
const deleteAllBtn = document.getElementById('delete-all-btn');
const settingsBtn = document.getElementById('settings-btn');
const settingsMenu = document.getElementById('settings-menu');
const importFileInput = document.getElementById('import-file-input');

const prevDayBtn = document.getElementById('prev-day-btn');
const nextDayBtn = document.getElementById('next-day-btn');

// No edit mode: appointments are only created and deleted via popup.
const formTitle = document.getElementById('form-title');
const detailsPopup = document.getElementById('details-popup');
const detailsPopupCard = document.getElementById('details-popup-card');
const detailsPopupContent = document.getElementById('details-popup-content');
const detailsEditBtn = document.getElementById('details-edit-btn');
const detailsOkBtn = document.getElementById('details-ok-btn');

let currentSelectedDate = ''; // This will help the app remember which day you tapped
let appointments = [];

function getAppointmentColorClass(appt) {
    if (appt.services.includes('Color')) {
        return 'block-color';
    }
    if (appt.services.includes('Perm')) {
        return 'block-perm';
    }
    if (appt.services.includes('Styling')) {
        return 'block-styling';
    }
    if (appt.services.includes('Shampoo')) {
        return 'block-shampoo';
    }
    return 'block-haircut';
}

function getAppointmentBackgroundColor(colorClass) {
    switch (colorClass) {
        case 'block-color':
            return '#fceeff';
        case 'block-perm':
            return '#fff5f3';
        case 'block-styling':
            return '#fff8f0';
        case 'block-shampoo':
            return '#f8fff6';
        default:
            return '#eef6ff';
    }
}

function getLocalStorageKey() {
    return 'appointments_data_v1';
}

function loadLocalCache() {
    try {
        return JSON.parse(localStorage.getItem(getLocalStorageKey())) || [];
    } catch (error) {
        return [];
    }
}

function saveLocalCache() {
    try {
        localStorage.setItem(getLocalStorageKey(), JSON.stringify(appointments));
    } catch (error) {
        console.error('Unable to save appointments to localStorage:', error);
    }
}

function importAppointmentsFromJson(json) {
    if (!Array.isArray(json)) {
        throw new Error('Import file must contain an array of appointments.');
    }

    const sanitized = json.map(item => ({
        id: item.id || Date.now() + Math.floor(Math.random() * 1000),
        clientName: item.clientName || '',
        date: item.date || '',
        time: item.time || '',
        duration: item.duration || 15,
        services: Array.isArray(item.services) ? item.services : [],
        peopleCount: item.peopleCount || '1',
        phone: item.phone || '',
        notes: item.notes || ''
    }));

    return sanitized.filter(appt => appt.date && appt.time && appt.clientName);
}

function showAppViews() {
    calendarView.style.display = 'block';
    dailyView.style.display = 'none';
    formView.style.display = 'none';
}

function saveAppointments() {
    saveLocalCache();
}

function loadAppointments() {
    appointments = loadLocalCache();
}

function exportAppointments() {
    const blob = new Blob([JSON.stringify(appointments, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'appointments.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function handleImportFile(file) {
    const reader = new FileReader();
    reader.onload = function() {
        try {
            const imported = JSON.parse(reader.result);
            const merged = importAppointmentsFromJson(imported);
            if (merged.length === 0) {
                alert('No valid appointments found in the imported file.');
                return;
            }
            appointments = merged;
            saveAppointments();
            renderCalendar();
            if (currentSelectedDate) {
                renderDailyAppointments();
            }
            alert('Appointments imported successfully.');
        } catch (error) {
            alert('Failed to import appointments: ' + error.message);
        }
    };
    reader.readAsText(file);
}

settingsBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    settingsMenu.classList.toggle('hidden');
});

importMenuBtn.addEventListener('click', () => {
    settingsMenu.classList.add('hidden');
    importFileInput.click();
});

exportMenuBtn.addEventListener('click', () => {
    settingsMenu.classList.add('hidden');
    exportAppointments();
});

deleteAllBtn.addEventListener('click', () => {
    settingsMenu.classList.add('hidden');
    if (confirm('Delete all appointments from this device?')) {
        appointments = [];
        saveAppointments();
        renderCalendar();
        if (currentSelectedDate) {
            renderDailyAppointments();
        }
    }
});

importFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) {
        handleImportFile(file);
    }
    importFileInput.value = '';
});

document.addEventListener('click', (event) => {
    if (!settingsMenu.contains(event.target) && event.target !== settingsBtn) {
        settingsMenu.classList.add('hidden');
    }
});

// Navigate from Daily View BACK to Calendar
dailyBackBtn.addEventListener('click', () => {
    dailyView.style.display = 'none';
    calendarView.style.display = 'block';
    dailyNavigationFooter.style.display = 'none';
});

// The daily-add button was removed; adding appointments still possible via timeline clicks.

// Navigate from the Form BACK to the Daily View
backBtn.addEventListener('click', () => {
    formView.style.display = 'none';
    dailyView.style.display = 'block';
    dailyNavigationFooter.style.display = 'flex';
});

// 4. Calendar Logic Setup
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
let currentDate = new Date(); // Grabs today's actual date

loadAppointments();
renderCalendar();

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // Figure out what day of the week the 1st lands on, and how many days are in the month
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    // Start building the HTML, now including the navigation arrows
    let calendarHTML = `
        <div class="month-navigation">
            <button onclick="changeMonth(-1)" class="month-btn">←</button>
            <h3 style="font-size: 30px;" class="month-name">${monthNames[month]} ${year}</h3>
            <button onclick="changeMonth(1)" class="month-btn">→</button>
        </div>
    `;
    calendarHTML += `<div class="calendar-grid">`;

    // Add the headers for the days of the week (Sun, Mon, Tue...)
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    daysOfWeek.forEach(day => {
        calendarHTML += `<div class="day-name">${day}</div>`;
    });

    // Fill the leading slots with the last days of the previous month
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = prevMonthDays - i;
        const prevDate = new Date(year, month - 1, day);
        const dateString = formatDate(prevDate);
        calendarHTML += `
            <div class="calendar-day adjacent-month" onclick="openDay('${dateString}')">
                ${day}
                ${renderDayDots(dateString)}
            </div>
        `;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const thisDateString = formatDate(new Date(year, month, day));
        const today = new Date();
        const todayString = formatDate(today);
        const isToday = (thisDateString === todayString);

        calendarHTML += `
            <div class="calendar-day ${isToday ? 'today' : ''}" onclick="openDay('${thisDateString}')">
                ${day}
                ${renderDayDots(thisDateString)}
            </div>
        `;
    }

    // Fill the trailing slots with the first days of the next month
    const totalCells = firstDay + daysInMonth;
    const trailingCells = (7 - (totalCells % 7)) % 7;
    for (let i = 1; i <= trailingCells; i++) {
        const nextDate = new Date(year, month + 1, i);
        const dateString = formatDate(nextDate);
        calendarHTML += `
            <div class="calendar-day adjacent-month" onclick="openDay('${dateString}')">
                ${i}
                ${renderDayDots(dateString)}
            </div>
        `;
    }

    calendarHTML += `</div>`; // Close the grid
    calendarContainer.innerHTML = calendarHTML;
}

function renderDayDots(dateString) {
    const daysAppts = appointments.filter(appt => appt.date === dateString);
    const fullDots = Math.floor(daysAppts.length / 2);
    const hasHalf = daysAppts.length % 2 === 1;
    let dotsHTML = '<div class="day-dots">';
    for (let i = 0; i < fullDots; i++) {
        dotsHTML += '<div class="dot"></div>';
    }
    if (hasHalf) {
        dotsHTML += '<div class="dot half"></div>';
    }
    dotsHTML += '</div>';
    return dotsHTML;
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// 5. What happens when she taps a day
function openDay(dateString) {
    const selectedDate = new Date(dateString + 'T00:00:00');
    currentSelectedDate = dateString;
    currentDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);

    const displayDate = selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    dailyTitle.innerText = displayDate;
        // Animate the title briefly so the user knows the day changed
        if (dailyTitle) {
            dailyTitle.classList.remove('day-change-animate');
            void dailyTitle.offsetWidth; // force reflow to restart animation
            dailyTitle.classList.add('day-change-animate');
            const handler = () => {
                dailyTitle.classList.remove('day-change-animate');
                dailyTitle.removeEventListener('animationend', handler);
            };
            dailyTitle.addEventListener('animationend', handler);
        }

    // Switch the screens
    calendarView.style.display = 'none';
    dailyView.style.display = 'block';
    dailyNavigationFooter.style.display = 'flex';

    // Draw the appointments for this specific day
    renderDailyAppointments();

    // Ensure no leftover transforms from prior interactions
    if (dailyViewContent) {
        dailyViewContent.style.transition = '';
        dailyViewContent.style.transform = '';
    }
}

function openNewAppointmentForm(date, time) {
    appointmentForm.reset();

    document.getElementById('appt-date').value = date;
    document.getElementById('appt-time').value = time;
    formTitle.innerText = 'New Appointment';

    dailyView.style.display = 'none';
    dailyNavigationFooter.style.display = 'none';
    formView.style.display = 'block';
    window.scrollTo(0, 0);
}

// Start the app
renderCalendar();

// 6. Saving Appointment Datalet calendarHTML = `<h3>${monthNames[month]} ${year}</h3>`;
const appointmentForm = document.getElementById('appointment-form');

appointmentForm.addEventListener('submit', async function(event) {
    // Stop the form from refreshing the page (which is the default web behavior)
    event.preventDefault();

    // Gather the multi-select checkboxes (Haircut, Color, Shampoo)
    const selectedServices = [];
    const checkboxes = document.querySelectorAll('input[name="service"]:checked');
    checkboxes.forEach(box => selectedServices.push(box.value));
    
    if (selectedServices.length === 0) {
        alert("Please select the services.");
        return; // This stops the rest of the save function from running!
    }
    
    // Create the data package (always create a new appointment)
    const appointmentData = {
        id: Date.now(),
        clientName: document.getElementById('client-name').value,
        date: document.getElementById('appt-date').value,
        time: document.getElementById('appt-time').value,
        duration: 15,
        services: selectedServices,
        peopleCount: document.querySelector('input[name="people"]:checked').value,
        phone: document.getElementById('phone').value,
        notes: document.getElementById('notes').value
    };

    // Always add new appointments (no edit mode)
    appointments.push(appointmentData);
    currentSelectedDate = appointmentData.date;

    saveAppointments();
    appointmentForm.reset();
    formView.style.display = 'none';
    dailyView.style.display = 'block';
    dailyNavigationFooter.style.display = 'flex';
    renderDailyAppointments();
    renderCalendar();
});

function renderDailyAppointments() {
    dailyListContainer.innerHTML = ''; 

    const todaysAppointments = appointments.filter(appt => appt.date === currentSelectedDate);

    // Create the timeline container
    let timelineHTML = `<div class="timeline-container">`;

    // 1. Draw the time labels and clickable slots between each 15-minute line
    const slotCount = 40; // 9:00 through 18:45 inclusive
    for (let slotIndex = 0; slotIndex <= slotCount; slotIndex++) {
        const minutesFrom9AM = slotIndex * 15;
        const topPosition = minutesFrom9AM * 3;
        const hour = 9 + Math.floor(minutesFrom9AM / 60);
        const minute = minutesFrom9AM % 60;
        const displayHour = hour > 12 ? hour - 12 : hour;
        const displayMinute = minute === 0 ? '00' : String(minute).padStart(2, '0');
        const amPm = hour >= 12 ? 'PM' : 'AM';
        const timeLabel = minute === 0 ? `${displayHour}${amPm}` : `${displayHour}:${displayMinute}`;
        const ariaTimeLabel = minute === 0 ? `${displayHour} ${amPm}` : `${displayHour}:${displayMinute} ${amPm}`;

        const labelClass = minute === 0 ? 'time-label top-hour-label' : 'time-label interval-label';
        timelineHTML += `<div class="${labelClass}" style="top: ${topPosition}px">${timeLabel}</div>`;

        if (slotIndex < slotCount) {
            const slotHour = hour;
            const slotMinute = minute;
            const slotTimeValue = `${String(slotHour).padStart(2, '0')}:${String(slotMinute).padStart(2, '0')}`;
            timelineHTML += `<button type="button" class="timeline-slot" style="top: ${topPosition}px" onclick="openNewAppointmentForm('${currentSelectedDate}', '${slotTimeValue}')" aria-label="Schedule appointment at ${ariaTimeLabel}"></button>`;
        }
    }

    // 2. Draw the appointment blocks
    todaysAppointments.forEach(appt => {
        const apptDuration = 15;

        const [hourStr, minStr] = appt.time.split(':');
        const hour = parseInt(hourStr);
        const min = parseInt(minStr);

        // Calculate total minutes from 9 AM, then multiply by 3 for our new scale!
        const minutesFrom9AM = ((hour - 9) * 60) + min;
        const topPx = minutesFrom9AM * 3;
        const heightPx = apptDuration * 3;

        // --- UPDATED COLOR PRIORITY LOGIC ---
        let colorClass = 'block-haircut'; // Default to Haircut (Blue)

        if (appt.services.includes('Color')) {
            colorClass = 'block-color';      // Highest priority: Pink
        } else if (appt.services.includes('Perm')) {
            colorClass = 'block-perm';       // Next: Purple
        } else if (appt.services.includes('Styling')) {
            colorClass = 'block-styling';    // Next: Orange
        } else if (appt.services.includes('Shampoo')) {
            colorClass = 'block-shampoo';    // Next: Green
        }
        // ------------------------------------

        // Create the block (Now with the dynamic colorClass injected!)
        timelineHTML += `
            <div class="visual-block ${colorClass}" style="top: ${topPx}px; height: ${heightPx}px;" onclick="viewAppointmentDetails(${appt.id})">
                <div class="visual-block-title"><strong>${appt.clientName}</strong></div>
                <div class="visual-block-meta">${appt.services.join(', ')}</div>
            </div>
        `;
    });

    timelineHTML += `</div>`; // Close timeline container

    dailyListContainer.innerHTML = timelineHTML;
}

function closeDetailsPopup() {
    detailsPopup.classList.add('hidden');
}

detailsPopup.addEventListener('click', (event) => {
    if (event.target === detailsPopup) {
        closeDetailsPopup();
    }
});

function viewAppointmentDetails(id) {
    const appt = appointments.find(a => a.id === id);
    if (!appt) return;

    detailsPopupContent.innerHTML = '';

    const [year, month, day] = appt.date.split('-');
    const dateObject = new Date(Number(year), Number(month) - 1, Number(day));
    const dateLabel = dateObject.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    }).replace(/,/g, '');

    const [hourString, minuteString] = appt.time.split(':');
    let hour = parseInt(hourString, 10);
    const minute = parseInt(minuteString, 10);
    const period = hour >= 12 ? 'pm' : 'am';
    hour = hour % 12 === 0 ? 12 : hour % 12;
    const formattedTime = `${hour}${minute === 0 ? '' : `:${String(minute).padStart(2, '0')}`}${period}`;
    const dateTimeLine = `${dateLabel} • ${formattedTime}`;
    const peopleLine = `${appt.peopleCount} ${appt.peopleCount > 1 ? 'people' : 'person'}`;

    detailsPopupContent.innerHTML += `
        <div class="details-popup-line details-popup-title">${appt.clientName}</div>
        <div class="details-popup-line details-popup-subline">${dateTimeLine}</div>
        <div class="details-popup-line details-popup-line--muted">${appt.services.join(', ')}</div>
        <div class="details-popup-line details-popup-line--muted">${peopleLine}</div>
    `;

    if (appt.phone) {
        detailsPopupContent.innerHTML += `
            <div class="details-popup-line details-popup-line--muted">${appt.phone}</div>
        `;
    }

    if (appt.notes) {
        detailsPopupContent.innerHTML += `
            <div class="details-popup-line details-popup-line--muted">${appt.notes}</div>
        `;
    }

    const colorClass = getAppointmentColorClass(appt);
    detailsPopupCard.style.backgroundColor = getAppointmentBackgroundColor(colorClass);
    detailsPopupCard.style.border = '1px solid rgba(0,0,0,0.08)';

    // Replace Edit action with Delete action
    detailsEditBtn.innerText = 'Delete';
    detailsEditBtn.style.background = '#ff3b30';
    detailsEditBtn.style.color = '#fff';
    detailsEditBtn.onclick = () => {
        appointments = appointments.filter(a => a.id !== id);
        saveAppointments();
        closeDetailsPopup();
        renderDailyAppointments();
        renderCalendar();
    };
    detailsOkBtn.onclick = closeDetailsPopup;
    detailsPopup.classList.remove('hidden');
}

// Edit mode removed: appointments are viewed and deleted from the popup only.

// 11. Change the Month
function changeMonth(direction) {
    // 1. Add or subtract a month based on which arrow was clicked
    currentDate.setMonth(currentDate.getMonth() + direction);
    
    // --- NEW ANIMATION LOGIC ---
    // Grab the main calendar view container
    const calendarContainer = document.getElementById('calendar-view');
    
    // Quickly remove old animation classes so we can replay them
    calendarContainer.classList.remove('slide-in-right', 'slide-in-left');
    
    // Force the browser to register the removal before adding it back (Reflow)
    void calendarContainer.offsetWidth; 
    
    // Apply the correct animation based on which arrow was tapped
    if (direction === 1) {
        calendarContainer.classList.add('slide-in-right'); // Next month slides in from the right
    } else {
        calendarContainer.classList.add('slide-in-left');  // Previous month slides in from the left
    }
    // ---------------------------

    // 2. Redraw the calendar with the new month
    renderCalendar();

    // Clear any inline transforms that might remain
    if (calendarView) {
        calendarView.style.transition = '';
        calendarView.style.transform = '';
    }
}

// 12. Daily View Navigation (Previous / Next Day)
function changeDailyViewDay(direction) {
    // 1. Grab the current date she is looking at
    const currentDateObj = new Date(currentSelectedDate + 'T00:00:00');
    
    // 2. Add or subtract a day (-1 for prev, 1 for next)
    currentDateObj.setDate(currentDateObj.getDate() + direction);
    
    // 3. Format the new date back into our standard "YYYY-MM-DD" memory format
    const year = currentDateObj.getFullYear();
    const month = String(currentDateObj.getMonth() + 1).padStart(2, '0');
    const day = String(currentDateObj.getDate()).padStart(2, '0');
    
    // 4. Save the new date into memory
    currentSelectedDate = `${year}-${month}-${day}`;
    
    // 5. Update the Header Title with the new date
    const displayDate = currentDateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    dailyTitle.innerText = displayDate;
        // small animation for tapping a day from the calendar
        if (dailyTitle) {
            dailyTitle.classList.remove('day-change-animate');
            void dailyTitle.offsetWidth;
            dailyTitle.classList.add('day-change-animate');
            const handler2 = () => {
                dailyTitle.classList.remove('day-change-animate');
                dailyTitle.removeEventListener('animationend', handler2);
            };
            dailyTitle.addEventListener('animationend', handler2);
        }
    
    // Swipe animations removed — navigation is instant via button press

    // 6. Redraw the timeline to show the new day's appointments!
    renderDailyAppointments();
    
    // --- NEW FIX: Force the screen to scroll back to the top (9:00 AM) ---
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Clear any leftover transforms so the content can't be dragged off-screen
    if (dailyViewContent) {
        dailyViewContent.style.transition = '';
        dailyViewContent.style.transform = '';
    }
}

// Listen for the button clicks
// Restore day navigation button handlers
prevDayBtn.addEventListener('click', () => changeDailyViewDay(-1));
nextDayBtn.addEventListener('click', () => changeDailyViewDay(1));
