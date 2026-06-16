// 1. Grab the elements we need from the HTML
const calendarView = document.getElementById('calendar-view');
const formView = document.getElementById('form-view');
const backBtn = document.getElementById('back-btn');
const calendarContainer = document.getElementById('calendar-container');

const authView = document.getElementById('auth-view');
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const authStatus = document.getElementById('auth-status');
const userIconBtn = document.getElementById('user-icon-btn');
const userDropdown = document.getElementById('user-dropdown');
const userInfo = document.getElementById('user-info');
const userLogoutBtn = document.getElementById('user-logout-btn');

const dailyView = document.getElementById('daily-view');
const dailyBackBtn = document.getElementById('daily-back-btn');
const dailyAddBtn = document.getElementById('daily-add-btn');
const dailyListContainer = document.getElementById('daily-list-container');
const dailyTitle = document.getElementById('daily-title');

const prevDayBtn = document.getElementById('prev-day-btn');
const nextDayBtn = document.getElementById('next-day-btn');

let editingAppointmentId = null; // Keeps track of which appointment we are editing
const formTitle = document.getElementById('form-title');
const deleteBtn = document.getElementById('delete-btn');
const detailsPopup = document.getElementById('details-popup');
const detailsPopupCard = document.getElementById('details-popup-card');
const detailsPopupContent = document.getElementById('details-popup-content');
const detailsEditBtn = document.getElementById('details-edit-btn');
const detailsOkBtn = document.getElementById('details-ok-btn');

let currentSelectedDate = ''; // This will help the app remember which day you tapped
let appointments = [];
let currentUser = null;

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

function getLocalStorageKey(uid) {
    return uid ? `momsAppointments_${uid}` : null;
}

function loadLocalCache(uid) {
    const key = getLocalStorageKey(uid);
    if (!key) {
        return [];
    }
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch (error) {
        return [];
    }
}

function saveLocalCache(uid) {
    const key = getLocalStorageKey(uid);
    if (!key) {
        return;
    }
    localStorage.setItem(key, JSON.stringify(appointments));
}

const firebaseConfig = {
    apiKey: "AIzaSyAOqV-9yxgRjHrtw7deh0BZ4JtE9jclWJQ",
    authDomain: "appointment-scheduler-df490.firebaseapp.com",
    projectId: "appointment-scheduler-df490",
    appId: "1:38745978279:web:a4caa41074bb52e50a7282"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

function showAuthView() {
    authView.style.display = 'block';
    calendarView.style.display = 'none';
    dailyView.style.display = 'none';
    formView.style.display = 'none';
}

showAuthView();

function showAppViews() {
    authView.style.display = 'none';
    calendarView.style.display = 'block';
}

async function saveAppointmentsForUser() {
    if (!currentUser) return;

    saveLocalCache(currentUser.uid);

    try {
        await db.collection('users').doc(currentUser.uid).set({ appointments });
    } catch (error) {
        console.error('Unable to save appointments:', error);
        authStatus.innerText = 'Unable to save appointments. Check your network connection.';
    }
}

async function loadAppointmentsForUser(user) {
    try {
        const userDoc = await db.collection('users').doc(user.uid).get();
        const localCache = loadLocalCache(user.uid);

        if (userDoc.exists) {
            const remoteAppointments = userDoc.data().appointments || [];
            if (remoteAppointments.length === 0 && localCache.length > 0) {
                appointments = localCache;
                await db.collection('users').doc(user.uid).set({ appointments });
            } else {
                appointments = remoteAppointments;
                saveLocalCache(user.uid);
            }
        } else {
            appointments = localCache;
            if (localCache.length > 0) {
                await db.collection('users').doc(user.uid).set({ appointments });
            }
        }
    } catch (error) {
        console.error('Unable to load appointments:', error);
        authStatus.innerText = 'Unable to load appointments. Check your network connection.';
        appointments = loadLocalCache(user.uid);
    }
}

function updateAuthUI(user) {
    if (user) {
        const displayName = user.displayName || user.email || 'User';
        const email = user.email || '';
        authStatus.innerText = `Signed in as ${displayName}`;
        loginBtn.style.display = 'none';
        logoutBtn.style.display = 'none';
        userInfo.innerHTML = `
            <div class="user-info-name">${displayName}</div>
            <div class="user-info-email">${email}</div>
        `;
        userIconBtn.style.display = 'inline-flex';
        userDropdown.classList.add('hidden');
        showAppViews();
    } else {
        authStatus.innerText = appointments.length > 0
            ? 'Signed out. Sign in to sync appointments.'
            : 'Sign in to sync appointments across devices.';
        loginBtn.style.display = 'inline-block';
        logoutBtn.style.display = 'none';
        userIconBtn.style.display = 'none';
        userDropdown.classList.add('hidden');

        if (appointments.length > 0) {
            showAppViews();
            renderCalendar();
        } else {
            showAuthView();
        }
    }
}

loginBtn.addEventListener('click', async () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
        await auth.signInWithPopup(provider);
    } catch (error) {
        // If a popup is blocked or unavailable, fall back to redirect mode.
        if (error.code === 'auth/popup-blocked' || error.code === 'auth/cancelled-popup-request') {
            try {
                await auth.signInWithRedirect(provider);
            } catch (redirectError) {
                alert('Google sign-in failed: ' + redirectError.message);
            }
        } else {
            alert('Google sign-in failed: ' + error.message);
        }
    }
});

logoutBtn.addEventListener('click', async () => {
    await auth.signOut();
});

auth.getRedirectResult().catch(error => {
    console.error('Redirect sign-in error:', error);
    authStatus.innerText = 'Google sign-in failed: ' + error.message;
});

auth.onAuthStateChanged(async (user) => {
    currentUser = user;

    if (user) {
        authStatus.innerText = 'Loading appointments...';
        updateAuthUI(user);
        await loadAppointmentsForUser(user);
        renderCalendar();
        if (currentSelectedDate) {
            renderDailyAppointments();
        }
    } else {
        appointments = [];
        editingAppointmentId = null;
        currentSelectedDate = '';
        updateAuthUI(null);
    }
});

userIconBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    userDropdown.classList.toggle('hidden');
});

userLogoutBtn.addEventListener('click', async () => {
    await auth.signOut();
    userDropdown.classList.add('hidden');
});

document.addEventListener('click', (event) => {
    if (!userDropdown.contains(event.target) && !userIconBtn.contains(event.target)) {
        userDropdown.classList.add('hidden');
    }
});

// Navigate from Daily View BACK to Calendar
dailyBackBtn.addEventListener('click', () => {
    dailyView.style.display = 'none';
    calendarView.style.display = 'block';
});

// Navigate from Daily View FORWARD to the Add Form
dailyAddBtn.addEventListener('click', () => {
    editingAppointmentId = null; // Tell the app we are adding, not editing
    appointmentForm.reset();     // Clear out any old data
    
    // Reset the UI for a new appointment
    formTitle.innerText = "New Appointment";
    deleteBtn.style.display = 'none'; // Hide the delete button

    // Switch screens
    dailyView.style.display = 'none';
    formView.style.display = 'block';
    window.scrollTo(0, 0);
    document.getElementById('appt-date').value = currentSelectedDate;
});

// Navigate from the Form BACK to the Daily View
backBtn.addEventListener('click', () => {
    formView.style.display = 'none';
    dailyView.style.display = 'block';
});

// 4. Calendar Logic Setup
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
let currentDate = new Date(); // Grabs today's actual date

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // Figure out what day of the week the 1st lands on, and how many days are in the month
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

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

    // Add invisible empty boxes for the days before the 1st of the month
    for (let i = 0; i < firstDay; i++) {
        calendarHTML += `<div class="calendar-day empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
    
        // 1. Format dates and check if it's "Today"
        const formattedDay = String(day).padStart(2, '0');
        const formattedMonth = String(month + 1).padStart(2, '0');
        const thisDateString = `${year}-${formattedMonth}-${formattedDay}`;

        const today = new Date();
        const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        const isToday = (thisDateString === todayString);

        // 2. Prepare dots
        const daysAppts = appointments.filter(appt => appt.date === thisDateString);
        const dotCount = Math.floor(daysAppts.length / 2);
        let dotsHTML = '<div class="day-dots">';
        for (let i = 0; i < dotCount; i++) {
            dotsHTML += '<div class="dot"></div>';
        }
        dotsHTML += '</div>';

        // 3. Draw the day block
        // We apply the 'today' class if it's a match, but ALWAYS include the onclick
        calendarHTML += `
            <div class="calendar-day ${isToday ? 'today' : ''}" onclick="openDay(${day})">
                ${day}
                ${dotsHTML}
            </div>
        `;
}

    calendarHTML += `</div>`; // Close the grid

    // Inject all this generated HTML into the screen
    calendarContainer.innerHTML = calendarHTML;
}

// 5. What happens when she taps a day
function openDay(day) {
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const formattedDay = String(day).padStart(2, '0');
    
    // Save the date she tapped into our memory variable
    currentSelectedDate = `${year}-${month}-${formattedDay}`;

    // Format the date to look nice for the header (e.g., "Tuesday, Oct 15")
    const displayDate = new Date(currentSelectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    dailyTitle.innerText = displayDate;

    // Switch the screens
    calendarView.style.display = 'none';
    dailyView.style.display = 'block';

    // Draw the appointments for this specific day
    renderDailyAppointments();
}

function openNewAppointmentForm(date, time) {
    editingAppointmentId = null;
    appointmentForm.reset();

    document.getElementById('appt-date').value = date;
    document.getElementById('appt-time').value = time;
    formTitle.innerText = 'New Appointment';
    deleteBtn.style.display = 'none';

    dailyView.style.display = 'none';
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
    
    // Create the data package (keep the old ID if editing, or make a new one if adding)
    const appointmentData = {
        id: editingAppointmentId ? editingAppointmentId : Date.now(),
        clientName: document.getElementById('client-name').value,
        date: document.getElementById('appt-date').value,
        time: document.getElementById('appt-time').value,
        duration: 15,
        services: selectedServices,
        peopleCount: document.querySelector('input[name="people"]:checked').value,
        phone: document.getElementById('phone').value,
        notes: document.getElementById('notes').value
    };

    if (editingAppointmentId) {
        // If editing, find the old appointment and overwrite it
        const index = appointments.findIndex(a => a.id === editingAppointmentId);
        appointments[index] = appointmentData;
    } else {
        // If adding, push it as a brand new appointment
        appointments.push(appointmentData);
    }

    await saveAppointmentsForUser();
    appointmentForm.reset();
    formView.style.display = 'none';
    dailyView.style.display = 'block';
    renderDailyAppointments();
    renderCalendar();
});

function renderDailyAppointments() {
    dailyListContainer.innerHTML = ''; 

    const todaysAppointments = appointments.filter(appt => appt.date === currentSelectedDate);

    // Create the timeline container
    let timelineHTML = `<div class="timeline-container">`;

    // 1. Draw the time labels (9 AM to 7 PM)
    for (let hour = 9; hour <= 19; hour++) {
        const topPosition = (hour - 9) * 180; // Now 180 pixels per hour!
        const displayHour = hour > 12 ? hour - 12 : hour;
        const amPm = hour >= 12 ? 'PM' : 'AM';
        
        const timeValue = `${String(hour).padStart(2, '0')}:00`;
        timelineHTML += `<div class="time-label clickable" style="top: ${topPosition}px" onclick="openNewAppointmentForm('${currentSelectedDate}', '${timeValue}')">${displayHour}:00 ${amPm}</div>`;
        
        // Draw the 15, 30, and 45-minute labels
        if (hour < 19) {
            timelineHTML += `<div class="time-label clickable" style="top: ${topPosition + 45}px; color: #929292;" onclick="openNewAppointmentForm('${currentSelectedDate}', '${String(hour).padStart(2, '0')}:15')">${displayHour}:15</div>`;
            timelineHTML += `<div class="time-label clickable" style="top: ${topPosition + 90}px; color: #929292;" onclick="openNewAppointmentForm('${currentSelectedDate}', '${String(hour).padStart(2, '0')}:30')">${displayHour}:30</div>`;
            timelineHTML += `<div class="time-label clickable" style="top: ${topPosition + 135}px; color: #929292;" onclick="openNewAppointmentForm('${currentSelectedDate}', '${String(hour).padStart(2, '0')}:45')">${displayHour}:45</div>`;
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
                <div class="visual-block-meta">${appt.services.join(', ')} · ${appt.peopleCount} ${appt.peopleCount > 1 ? 'people' : 'person'}</div>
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

    detailsEditBtn.onclick = () => {
        closeDetailsPopup();
        editAppointment(id);
    };
    detailsOkBtn.onclick = closeDetailsPopup;
    detailsPopup.classList.remove('hidden');
}

// 9. Edit an Existing Appointment
function editAppointment(id) {
    // Find the specific appointment in our filing cabinet
    const appt = appointments.find(a => a.id === id);
    if (!appt) return;

    // Set our tracking variable so the app knows we are editing
    editingAppointmentId = id;

    // Fill the form text boxes with the saved data
    document.getElementById('client-name').value = appt.clientName;
    document.getElementById('appt-date').value = appt.date;
    document.getElementById('appt-time').value = appt.time;
    // Find the radio button that matches the saved number of people and check it
    const savedPeople = appt.peopleCount || "1";
    const peopleRadio = document.querySelector(`input[name="people"][value="${savedPeople}"]`);
    if (peopleRadio) {
        peopleRadio.checked = true;
    }
    document.getElementById('phone').value = appt.phone || '';
    document.getElementById('notes').value = appt.notes || '';

    // Check the correct service boxes
    const checkboxes = document.querySelectorAll('input[name="service"]');
    checkboxes.forEach(box => {
        box.checked = appt.services.includes(box.value);
    });

    // Change the form title and show the Delete button
    formTitle.innerText = "Edit Appointment";
    deleteBtn.style.display = 'block';

    // Switch from the Daily View to the Form View
    dailyView.style.display = 'none';
    formView.style.display = 'block';
    window.scrollTo(0, 0);
}

// 10. Delete Logic
deleteBtn.addEventListener('click', async () => {
    // Ask for confirmation so she doesn't accidentally delete someone!
    if (confirm("Are you sure you want to delete this appointment?")) {
        // Filter out the appointment we are currently editing
        appointments = appointments.filter(a => a.id !== editingAppointmentId);
        
        await saveAppointmentsForUser();
        
        // Clear the form and go back to the daily timeline
        appointmentForm.reset();
        formView.style.display = 'none';
        dailyView.style.display = 'block';
        renderDailyAppointments();
        renderCalendar();
    }
});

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
    
    // --- NEW ANIMATION LOGIC ---
    const listContainer = document.getElementById('daily-list-container');
    
    // Quickly remove old animation classes so we can replay them
    listContainer.classList.remove('slide-in-right', 'slide-in-left');
    
    // This weird-looking line forces the browser to register the removal before adding it back
    void listContainer.offsetWidth; 
    
    // Apply the correct animation based on which arrow was tapped
    if (direction === 1) {
        listContainer.classList.add('slide-in-right'); // Next day slides in from the right
    } else {
        listContainer.classList.add('slide-in-left');  // Previous day slides in from the left
    }
    // ---------------------------

    // 6. Redraw the timeline to show the new day's appointments!
    renderDailyAppointments();
    
    // --- NEW FIX: Force the screen to scroll back to the top (9:00 AM) ---
    window.scrollTo({ top: 0, behavior: 'instant' });
}

// Listen for the button clicks
prevDayBtn.addEventListener('click', () => changeDailyViewDay(-1));
nextDayBtn.addEventListener('click', () => changeDailyViewDay(1));
