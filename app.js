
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


const formTitle = document.getElementById('form-title');
const detailsPopup = document.getElementById('details-popup');
const detailsPopupCard = document.getElementById('details-popup-card');
const detailsPopupContent = document.getElementById('details-popup-content');
const detailsEditBtn = document.getElementById('details-edit-btn');
const detailsOkBtn = document.getElementById('details-ok-btn');

let currentSelectedDate = '';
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
            return '#f5edff';
        case 'block-perm':
            return '#fff0f0';
        case 'block-styling':
            return '#fff4e6';
        case 'block-shampoo':
            return '#edfcf2';
        default:
            return '#ededfa';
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
    calendarView.style.display = 'flex';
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
    reader.onload = function () {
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


dailyBackBtn.addEventListener('click', () => {
    dailyView.style.display = 'none';
    calendarView.style.display = 'flex';
    dailyNavigationFooter.style.display = 'none';
});




backBtn.addEventListener('click', () => {
    formView.style.display = 'none';
    dailyView.style.display = 'block';
    dailyNavigationFooter.style.display = 'flex';
});


const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
let currentDate = new Date();

loadAppointments();
renderCalendar();

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();


    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();


    let calendarHTML = `
        <div class="month-navigation">
            <button onclick="changeMonth(-1)" class="month-btn">←</button>
            <h3 style="font-size: 30px;" class="month-name">${monthNames[month]} ${year}</h3>
            <button onclick="changeMonth(1)" class="month-btn">→</button>
        </div>
    `;
    calendarHTML += `<div class="calendar-grid">`;


    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    daysOfWeek.forEach(day => {
        calendarHTML += `<div class="day-name">${day}</div>`;
    });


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

    calendarHTML += `</div>`;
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


function openDay(dateString) {
    const selectedDate = new Date(dateString + 'T00:00:00');
    currentSelectedDate = dateString;
    currentDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);

    const displayDate = selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    dailyTitle.innerText = displayDate;

    if (dailyTitle) {
        dailyTitle.classList.remove('day-change-animate');
        void dailyTitle.offsetWidth;
        dailyTitle.classList.add('day-change-animate');
        const handler = () => {
            dailyTitle.classList.remove('day-change-animate');
            dailyTitle.removeEventListener('animationend', handler);
        };
        dailyTitle.addEventListener('animationend', handler);
    }


    calendarView.style.display = 'none';
    dailyView.style.display = 'block';
    dailyNavigationFooter.style.display = 'flex';


    renderDailyAppointments();

    // The daily view has its own scroll container, so we must reset its scrollTop
    if (dailyViewContent) {
        dailyViewContent.scrollTop = 0;
    }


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


renderCalendar();


const appointmentForm = document.getElementById('appointment-form');

appointmentForm.addEventListener('submit', async function (event) {

    event.preventDefault();


    const selectedServices = [];
    const checkboxes = document.querySelectorAll('input[name="service"]:checked');
    checkboxes.forEach(box => selectedServices.push(box.value));

    if (selectedServices.length === 0) {
        alert("Please select the services.");
        return;
    }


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


    let timelineHTML = `<div class="timeline-container">`;


    const slotCount = 40;
    for (let slotIndex = 0; slotIndex <= slotCount; slotIndex++) {
        const minutesFrom9AM = slotIndex * 15;
        const topPosition = minutesFrom9AM * 4;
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


    todaysAppointments.forEach(appt => {
        const apptDuration = 15;

        const [hourStr, minStr] = appt.time.split(':');
        const hour = parseInt(hourStr);
        const min = parseInt(minStr);


        const minutesFrom9AM = ((hour - 9) * 60) + min;
        const topPx = minutesFrom9AM * 4;
        const heightPx = apptDuration * 4;


        let colorClass = 'block-haircut';

        if (appt.services.includes('Color')) {
            colorClass = 'block-color';
        } else if (appt.services.includes('Perm')) {
            colorClass = 'block-perm';
        } else if (appt.services.includes('Styling')) {
            colorClass = 'block-styling';
        } else if (appt.services.includes('Shampoo')) {
            colorClass = 'block-shampoo';
        }

        const displayHour = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
        const amPm = hour >= 12 ? 'PM' : 'AM';
        const displayMinute = min === 0 ? '' : `:${String(min).padStart(2, '0')}`;
        const cardTimeLabel = `${displayHour}${displayMinute}${amPm}`;

        timelineHTML += `
            <div class="visual-block ${colorClass}" style="top: ${topPx}px; height: ${heightPx}px;" onpointerdown="handleBlockPointerDown(event, ${appt.id})">
                <div class="visual-block-time">${cardTimeLabel}</div>
                <div class="visual-block-title"><strong>${appt.clientName}</strong></div>
                <div class="visual-block-meta">${appt.services.join(', ')}</div>
            </div>
        `;
    });

    timelineHTML += `</div>`;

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
    detailsPopupCard.style.border = '1px solid rgba(0,0,0,0.06)';


    detailsEditBtn.innerText = 'Delete';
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




function changeMonth(direction) {

    currentDate.setMonth(currentDate.getMonth() + direction);



    const calendarContainer = document.getElementById('calendar-view');


    calendarContainer.classList.remove('slide-in-right', 'slide-in-left');


    void calendarContainer.offsetWidth;


    if (direction === 1) {
        calendarContainer.classList.add('slide-in-right');
    } else {
        calendarContainer.classList.add('slide-in-left');
    }



    renderCalendar();


    if (calendarView) {
        calendarView.style.transition = '';
        calendarView.style.transform = '';
    }
}


function changeDailyViewDay(direction) {

    const currentDateObj = new Date(currentSelectedDate + 'T00:00:00');


    currentDateObj.setDate(currentDateObj.getDate() + direction);


    const year = currentDateObj.getFullYear();
    const month = String(currentDateObj.getMonth() + 1).padStart(2, '0');
    const day = String(currentDateObj.getDate()).padStart(2, '0');


    currentSelectedDate = `${year}-${month}-${day}`;


    const displayDate = currentDateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    dailyTitle.innerText = displayDate;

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


    renderDailyAppointments();

    // Slide animation on the timeline content
    const slideClass = direction === 1 ? 'daily-slide-left' : 'daily-slide-right';
    dailyListContainer.classList.remove('daily-slide-left', 'daily-slide-right');
    void dailyListContainer.offsetWidth;
    dailyListContainer.classList.add(slideClass);
    const slideHandler = () => {
        dailyListContainer.classList.remove(slideClass);
        dailyListContainer.removeEventListener('animationend', slideHandler);
    };
    dailyListContainer.addEventListener('animationend', slideHandler);


    window.scrollTo({ top: 0, behavior: 'instant' });


    if (dailyViewContent) {
        dailyViewContent.style.transition = '';
        dailyViewContent.style.transform = '';
    }
}



prevDayBtn.addEventListener('click', () => changeDailyViewDay(-1));
nextDayBtn.addEventListener('click', () => changeDailyViewDay(1));

// --- Drag and Drop Logic ---
let draggedBlockId = null;
let dragStartY = 0;
let dragStartTop = 0;
let isDragging = false;
let draggedElement = null;

function handleBlockPointerDown(event, apptId) {
    if (event.button !== 0 && event.type === 'pointerdown') return;
    event.preventDefault();
    event.stopPropagation();

    draggedBlockId = apptId;
    isDragging = false;
    draggedElement = event.currentTarget;
    dragStartY = event.clientY;
    dragStartTop = parseInt(draggedElement.style.top, 10) || 0;

    draggedElement.setPointerCapture(event.pointerId);

    draggedElement.addEventListener('pointermove', handleBlockPointerMove);
    draggedElement.addEventListener('pointerup', handleBlockPointerUp);
    draggedElement.addEventListener('pointercancel', handleBlockPointerUp);
}

function handleBlockPointerMove(event) {
    if (!draggedBlockId || !draggedElement) return;
    
    const deltaY = event.clientY - dragStartY;
    if (Math.abs(deltaY) > 3) {
        if (!isDragging) {
            isDragging = true;
            draggedElement.classList.add('dragging');
        }
        
        let newTop = dragStartTop + deltaY;
        newTop = Math.max(0, Math.min(newTop, 2400 - 60)); // timeline is 2400px, block is 60px
        draggedElement.style.top = `${newTop}px`;
    }
}

function handleBlockPointerUp(event) {
    if (!draggedBlockId || !draggedElement) return;

    draggedElement.removeEventListener('pointermove', handleBlockPointerMove);
    draggedElement.removeEventListener('pointerup', handleBlockPointerUp);
    draggedElement.removeEventListener('pointercancel', handleBlockPointerUp);
    draggedElement.releasePointerCapture(event.pointerId);
    draggedElement.classList.remove('dragging');

    if (!isDragging) {
        viewAppointmentDetails(draggedBlockId);
    } else {
        const currentTop = parseInt(draggedElement.style.top, 10);
        const snappedTop = Math.round(currentTop / 60) * 60; 
        
        const minutesFrom9AM = snappedTop / 4;
        const totalMinutes = (9 * 60) + minutesFrom9AM;
        const newHour = Math.floor(totalMinutes / 60);
        const newMinute = totalMinutes % 60;
        const newTimeStr = `${String(newHour).padStart(2, '0')}:${String(newMinute).padStart(2, '0')}`;

        const appt = appointments.find(a => a.id === draggedBlockId);
        
        if (appt && appt.time !== newTimeStr) {
            applyPushLogicAndSave(appt, newTimeStr);
        } else {
            renderDailyAppointments();
        }
    }

    draggedBlockId = null;
    draggedElement = null;
    isDragging = false;
}

function applyPushLogicAndSave(draggedAppt, newTimeStr) {
    const timeToMinutes = (t) => {
        const [h, m] = t.split(':');
        return parseInt(h) * 60 + parseInt(m);
    };
    const minToTimeStr = (m) => {
        const h = Math.floor(m / 60);
        const mm = m % 60;
        return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    };

    let occupied = new Set();
    let newMins = timeToMinutes(newTimeStr);
    
    // Max time is 19:00 = 1140 mins
    if (newMins > 1140) newMins = 1140;
    
    occupied.add(newMins);
    draggedAppt.time = minToTimeStr(newMins);

    const todaysAppts = appointments.filter(a => a.date === draggedAppt.date);
    let otherAppts = todaysAppts.filter(a => a.id !== draggedAppt.id);
    
    otherAppts.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
    
    for (let app of otherAppts) {
        let mins = timeToMinutes(app.time);
        if (occupied.has(mins)) {
            let nextMins = mins;
            while (occupied.has(nextMins)) {
                nextMins += 15;
            }
            if (nextMins <= 1140) {
                app.time = minToTimeStr(nextMins);
                mins = nextMins;
            } else {
                app.time = minToTimeStr(1140);
                mins = 1140;
            }
        }
        occupied.add(mins);
    }
    
    saveAppointments();
    renderDailyAppointments();
}
