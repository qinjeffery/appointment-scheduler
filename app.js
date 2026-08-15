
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
const dailyPrevHint = document.getElementById('daily-prev-hint');
const dailyNextHint = document.getElementById('daily-next-hint');

const importMenuBtn = document.getElementById('import-menu-btn');
const exportMenuBtn = document.getElementById('export-menu-btn');
const deleteAllBtn = document.getElementById('delete-all-btn');
const settingsBtn = document.getElementById('settings-btn');
const settingsMenu = document.getElementById('settings-menu');
const importFileInput = document.getElementById('import-file-input');

const prevDayBtn = document.getElementById('prev-day-btn');
const nextDayBtn = document.getElementById('next-day-btn');


const formTitle = document.getElementById('form-title');
const deleteApptBtn = document.getElementById('delete-appt-btn');
let deleteApptPrimed = false;
let deleteApptResetTimer = null;

function resetDeleteApptButton() {
    deleteApptPrimed = false;
    if (deleteApptResetTimer) {
        clearTimeout(deleteApptResetTimer);
        deleteApptResetTimer = null;
    }
    if (deleteApptBtn) {
        deleteApptBtn.textContent = 'Delete';
        deleteApptBtn.classList.remove('delete-confirm');
    }
}

let currentSelectedDate = '';
let appointments = [];
let viewTransitionTimer = null;
const viewTransitionDuration = 170;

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

function getAppointmentById(id) {
    return appointments.find(appt => String(appt.id) === String(id));
}

function getAppointmentDateTime(appt) {
    if (!appt.date || !appt.time) return null;

    const [year, month, day] = appt.date.split('-').map(Number);
    const [hour, minute] = appt.time.split(':').map(Number);
    return new Date(year, month - 1, day, hour, minute, 0, 0);
}

function isPastAppointment(appt, now = new Date()) {
    const appointmentDateTime = getAppointmentDateTime(appt);
    return appointmentDateTime ? appointmentDateTime < now : false;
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
        peopleCount: item.peopleCount || '1'
    }));

    return sanitized.filter(appt => appt.date && appt.time && appt.clientName);
}

function showAppViews() {
    calendarView.style.display = 'flex';
    dailyView.style.display = 'none';
    formView.style.display = 'none';
}

function resetDailyScroll() {
    if (!dailyViewContent) return;

    dailyViewContent.scrollTop = 0;

    if (typeof dailyViewContent.scrollTo === 'function') {
        dailyViewContent.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }

    requestAnimationFrame(() => {
        dailyViewContent.scrollTop = 0;
    });
}

function clearViewTransition() {
    if (viewTransitionTimer) {
        clearTimeout(viewTransitionTimer);
        viewTransitionTimer = null;
    }

    calendarView.classList.remove('calendar-view-pop-in', 'view-transition-lock', 'slide-in-right', 'slide-in-left');
    dailyView.classList.remove('daily-view-transition', 'daily-view-pop-in', 'daily-view-pop-out', 'view-transition-lock');
    dailyNavigationFooter.classList.remove('daily-footer-pop-in', 'daily-footer-pop-out', 'view-transition-lock');
    formView.classList.remove('form-view-transition', 'form-view-pop-in', 'form-view-pop-out', 'view-transition-lock');
}

function showDailyViewWithPopIn(onComplete) {
    clearViewTransition();

    dailyView.style.display = 'block';
    dailyNavigationFooter.style.display = 'flex';
    dailyView.classList.add('daily-view-transition', 'daily-view-pop-in', 'view-transition-lock');
    dailyNavigationFooter.classList.add('daily-footer-pop-in', 'view-transition-lock');

    viewTransitionTimer = setTimeout(() => {
        calendarView.style.display = 'none';
        dailyView.classList.remove('daily-view-transition', 'daily-view-pop-in', 'view-transition-lock');
        dailyNavigationFooter.classList.remove('daily-footer-pop-in', 'view-transition-lock');
        viewTransitionTimer = null;
        if (typeof onComplete === 'function') {
            onComplete();
        }
    }, viewTransitionDuration);
}

function showCalendarWithPopOut() {
    clearViewTransition();

    calendarView.style.display = 'flex';
    dailyView.classList.add('daily-view-transition', 'daily-view-pop-out', 'view-transition-lock');
    dailyNavigationFooter.classList.add('daily-footer-pop-out', 'view-transition-lock');
    calendarView.classList.add('calendar-view-pop-in', 'view-transition-lock');

    viewTransitionTimer = setTimeout(() => {
        dailyView.style.display = 'none';
        dailyNavigationFooter.style.display = 'none';
        dailyView.classList.remove('daily-view-transition', 'daily-view-pop-out', 'view-transition-lock');
        dailyNavigationFooter.classList.remove('daily-footer-pop-out', 'view-transition-lock');
        calendarView.classList.remove('calendar-view-pop-in', 'view-transition-lock');
        viewTransitionTimer = null;
    }, viewTransitionDuration);
}

function showFormWithPopIn() {
    clearViewTransition();

    formView.style.display = 'block';
    formView.classList.add('form-view-transition', 'form-view-pop-in', 'view-transition-lock');

    viewTransitionTimer = setTimeout(() => {
        dailyView.style.display = 'none';
        dailyNavigationFooter.style.display = 'none';
        formView.classList.remove('form-view-transition', 'form-view-pop-in', 'view-transition-lock');
        viewTransitionTimer = null;
    }, viewTransitionDuration);
}

function showDailyFromFormWithPopOut() {
    clearViewTransition();

    dailyView.style.display = 'block';
    dailyNavigationFooter.style.display = 'flex';
    formView.classList.add('form-view-transition', 'form-view-pop-out', 'view-transition-lock');
    dailyView.classList.add('daily-view-transition', 'daily-view-pop-in', 'view-transition-lock');
    dailyNavigationFooter.classList.add('daily-footer-pop-in', 'view-transition-lock');

    viewTransitionTimer = setTimeout(() => {
        formView.style.display = 'none';
        formView.classList.remove('form-view-transition', 'form-view-pop-out', 'view-transition-lock');
        dailyView.classList.remove('daily-view-transition', 'daily-view-pop-in', 'view-transition-lock');
        dailyNavigationFooter.classList.remove('daily-footer-pop-in', 'view-transition-lock');
        viewTransitionTimer = null;
    }, viewTransitionDuration);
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

let deleteAllPrimed = false;
let deleteAllResetTimer = null;

deleteAllBtn.addEventListener('click', (event) => {
    event.stopPropagation();

    if (!deleteAllPrimed) {
        // First tap: prime the button
        deleteAllPrimed = true;
        deleteAllBtn.textContent = 'Tap again to confirm';
        deleteAllBtn.classList.add('delete-all-confirm');

        // Auto-reset after 3 seconds
        deleteAllResetTimer = setTimeout(() => {
            deleteAllPrimed = false;
            deleteAllBtn.textContent = 'Delete all';
            deleteAllBtn.classList.remove('delete-all-confirm');
        }, 3000);
        return;
    }

    // Second tap: actually delete
    clearTimeout(deleteAllResetTimer);
    deleteAllPrimed = false;
    deleteAllBtn.textContent = 'Delete all';
    deleteAllBtn.classList.remove('delete-all-confirm');
    settingsMenu.classList.add('hidden');

    appointments = [];
    saveAppointments();
    renderCalendar();
    if (currentSelectedDate) {
        renderDailyAppointments();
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

calendarContainer.addEventListener('click', (event) => {
    const upcomingCard = event.target.closest('.upcoming-appointment-card');
    if (!upcomingCard || !calendarContainer.contains(upcomingCard)) return;

    openUpcomingAppointment(upcomingCard.dataset.appointmentId);
});


dailyBackBtn.addEventListener('click', () => {
    showCalendarWithPopOut();
});




backBtn.addEventListener('click', () => {
    resetDeleteApptButton();
    showDailyFromFormWithPopOut();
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
    calendarHTML += renderUpcomingAppointments();
    calendarContainer.innerHTML = calendarHTML;
}

function renderUpcomingAppointments() {
    const now = new Date();
    const todayString = formatDate(now);
    const upcomingAppointments = appointments
        .filter(appt => !isPastAppointment(appt, now))
        .sort((a, b) => {
            const dateCompare = a.date.localeCompare(b.date);
            if (dateCompare !== 0) return dateCompare;
            return a.time.localeCompare(b.time);
        });

    let upcomingHTML = `
        <section class="upcoming-section">
    `;

    if (upcomingAppointments.length === 0) {
        return `${upcomingHTML}<p class="upcoming-empty">没有即将到来的预约</p></section>`;
    }

    if (!upcomingAppointments.some(appt => appt.date === todayString)) {
        upcomingHTML += `<p class="upcoming-today-empty">今天没有更多预约</p>`;
    }

    const appointmentsByDate = new Map();
    upcomingAppointments.forEach(appt => {
        if (!appointmentsByDate.has(appt.date)) {
            appointmentsByDate.set(appt.date, []);
        }
        appointmentsByDate.get(appt.date).push(appt);
    });

    appointmentsByDate.forEach((dayAppointments, dateString) => {
        upcomingHTML += `
            <section class="upcoming-day">
                <h4 class="upcoming-day-heading">${getChineseUpcomingHeading(dateString)}</h4>
                <div class="upcoming-card-list">
        `;

        dayAppointments.forEach(appt => {
            const colorClass = getAppointmentColorClass(appt);
            upcomingHTML += `
                <button type="button" class="upcoming-appointment-card ${colorClass}" data-appointment-id="${escapeAttribute(String(appt.id))}">
                    <div class="visual-block-time">${formatAppointmentTime(appt.time)}</div>
                    <div class="upcoming-card-content">
                        <div class="visual-block-title"><strong>${escapeHtml(appt.clientName)}</strong></div>
                        <div class="visual-block-meta">${escapeHtml(appt.services.join(', '))}</div>
                    </div>
                </button>
            `;
        });

        upcomingHTML += `
                </div>
            </section>
        `;
    });

    upcomingHTML += `</section>`;
    return upcomingHTML;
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

function getChineseUpcomingHeading(dateString) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const date = new Date(dateString + 'T00:00:00');
    const dateLabel = `${date.getMonth() + 1}月${date.getDate()}日`;

    if (dateString === formatDate(today)) {
        return '今天';
    }

    if (dateString === formatDate(tomorrow)) {
        return `明天 ${dateLabel}`;
    }

    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    return `${dateLabel} ${weekdays[date.getDay()]}`;
}

function formatAppointmentTime(timeString) {
    const [hourString, minuteString] = timeString.split(':');
    let hour = parseInt(hourString, 10);
    const minute = parseInt(minuteString, 10);
    const amPm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 === 0 ? 12 : hour % 12;
    return `${hour}${minute === 0 ? '' : `:${String(minute).padStart(2, '0')}`}<span class="visual-block-ampm">${amPm}</span>`;
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function escapeAttribute(value) {
    return escapeHtml(value);
}

function updateDailyHeader(dateObj, dateString, animate = false) {
    if (!dailyTitle || !dateString) return;
    const displayDate = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    const isToday = (dateString === formatDate(new Date()));

    const targetHTML = isToday
        ? `<span class="daily-date-text">${escapeHtml(displayDate)}</span><span class="daily-today-badge">Today</span>`
        : `<span class="daily-date-text">${escapeHtml(displayDate)}</span>`;

    if (dailyTitle.innerHTML !== targetHTML) {
        dailyTitle.innerHTML = targetHTML;
    }

    const prevDateObj = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate() - 1);
    const nextDateObj = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate() + 1);

    const prevWeekday = prevDateObj.toLocaleDateString('en-US', { weekday: 'short' });
    const prevMonth = prevDateObj.toLocaleDateString('en-US', { month: 'short' });
    const prevDay = prevDateObj.getDate();

    const nextWeekday = nextDateObj.toLocaleDateString('en-US', { weekday: 'short' });
    const nextMonth = nextDateObj.toLocaleDateString('en-US', { month: 'short' });
    const nextDay = nextDateObj.getDate();

    if (dailyPrevHint) {
        dailyPrevHint.innerHTML = `<span class="hint-chevron">‹</span> <span class="hint-weekday">${escapeHtml(prevWeekday)}</span> <span class="hint-date">${escapeHtml(prevMonth)} ${prevDay}</span>`;
        dailyPrevHint.setAttribute('aria-label', `Previous day: ${prevWeekday}, ${prevMonth} ${prevDay}`);
    }

    if (dailyNextHint) {
        dailyNextHint.innerHTML = `<span class="hint-weekday">${escapeHtml(nextWeekday)}</span> <span class="hint-date">${escapeHtml(nextMonth)} ${nextDay}</span> <span class="hint-chevron">›</span>`;
        dailyNextHint.setAttribute('aria-label', `Next day: ${nextWeekday}, ${nextMonth} ${nextDay}`);
    }

    if (animate) {
        dailyTitle.classList.remove('day-change-animate');
        void dailyTitle.offsetWidth;
        dailyTitle.classList.add('day-change-animate');
        const handler = () => {
            dailyTitle.classList.remove('day-change-animate');
            dailyTitle.removeEventListener('animationend', handler);
        };
        dailyTitle.addEventListener('animationend', handler);
    }
}

function openDay(dateString, appointmentIdToCenter) {
    const selectedDate = new Date(dateString + 'T00:00:00');
    currentSelectedDate = dateString;
    currentDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);

    updateDailyHeader(selectedDate, dateString, true);

    renderDailyAppointments();

    resetDailyScroll();

    showDailyViewWithPopIn(() => {
        if (appointmentIdToCenter) {
            centerAppointmentInDailyView(appointmentIdToCenter);
        }
    });


    if (dailyViewContent) {
        dailyViewContent.style.transition = '';
        dailyViewContent.style.transform = '';
    }
}

function openUpcomingAppointment(appointmentId) {
    const appt = getAppointmentById(appointmentId);
    if (!appt) return;

    openDay(appt.date, appt.id);
}

function centerAppointmentInDailyView(appointmentId) {
    if (!dailyViewContent) return;

    requestAnimationFrame(() => {
        const appointmentCard = Array.from(dailyListContainer.querySelectorAll('[data-appointment-id]'))
            .find(card => card.dataset.appointmentId === String(appointmentId));
        if (!appointmentCard) return;

        const containerRect = dailyViewContent.getBoundingClientRect();
        const cardRect = appointmentCard.getBoundingClientRect();
        const footerHeight = dailyNavigationFooter ? dailyNavigationFooter.offsetHeight : 0;
        const visibleHeight = Math.max(1, dailyViewContent.clientHeight - footerHeight);
        const cardCenter = cardRect.top - containerRect.top + dailyViewContent.scrollTop + (cardRect.height / 2);
        const targetScrollTop = Math.max(0, cardCenter - (visibleHeight / 2));

        dailyViewContent.scrollTo({ top: targetScrollTop, left: 0, behavior: 'smooth' });
    });
}

function formatFormDateTime(dateString, timeString) {
    if (!dateString || !timeString) return '';
    const [year, month, day] = dateString.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
    const monthStr = dateObj.toLocaleDateString('en-US', { month: 'short' });
    const dayNum = dateObj.getDate();

    const [hourString, minuteString] = timeString.split(':');
    let hour = parseInt(hourString, 10);
    const minute = parseInt(minuteString, 10);
    const amPm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 === 0 ? 12 : hour % 12;
    const timeFormatted = minute === 0 ? `${hour} ${amPm}` : `${hour}:${String(minute).padStart(2, '0')} ${amPm}`;

    return `${weekday}, ${monthStr} ${dayNum} at ${timeFormatted}`;
}

function openNewAppointmentForm(date, time) {
    appointmentForm.reset();
    if (clientNameInput) {
        clientNameInput.value = '';
        clientNameInput.style.height = '';
    }

    document.getElementById('appt-id').value = '';
    document.getElementById('appt-date').value = date;
    document.getElementById('appt-time').value = time;

    const datetimeDisplay = document.getElementById('form-datetime-display');
    if (datetimeDisplay) {
        datetimeDisplay.textContent = formatFormDateTime(date, time);
    }

    formTitle.innerText = 'New Appointment';
    resetDeleteApptButton();
    if (deleteApptBtn) {
        deleteApptBtn.style.display = 'none';
    }

    window.scrollTo(0, 0);
    showFormWithPopIn();

    requestAnimationFrame(() => {
        autoResizeClientName();
    });
}

function openEditAppointmentForm(id) {
    const appt = getAppointmentById(id);
    if (!appt) return;

    appointmentForm.reset();

    document.getElementById('appt-id').value = appt.id;
    document.getElementById('appt-date').value = appt.date;
    document.getElementById('appt-time').value = appt.time;

    const datetimeDisplay = document.getElementById('form-datetime-display');
    if (datetimeDisplay) {
        datetimeDisplay.textContent = formatFormDateTime(appt.date, appt.time);
    }

    if (clientNameInput) {
        clientNameInput.value = appt.clientName;
    }

    const serviceCheckboxes = document.querySelectorAll('input[name="service"]');
    serviceCheckboxes.forEach(cb => {
        cb.checked = Array.isArray(appt.services) && appt.services.includes(cb.value);
    });

    const peopleRadio = document.querySelector(`input[name="people"][value="${appt.peopleCount}"]`);
    if (peopleRadio) {
        peopleRadio.checked = true;
    }

    formTitle.innerText = 'Edit Appointment';
    resetDeleteApptButton();
    if (deleteApptBtn) {
        deleteApptBtn.style.display = 'block';
    }

    window.scrollTo(0, 0);
    showFormWithPopIn();

    requestAnimationFrame(() => {
        autoResizeClientName();
        setTimeout(autoResizeClientName, 30);
    });
}


renderCalendar();


const appointmentForm = document.getElementById('appointment-form');
const clientNameInput = document.getElementById('client-name');

function autoResizeClientName() {
    if (!clientNameInput) return;
    clientNameInput.style.height = 'auto';
    if (clientNameInput.scrollHeight > 0) {
        clientNameInput.style.height = `${clientNameInput.scrollHeight}px`;
    }
}

if (clientNameInput) {
    clientNameInput.addEventListener('input', autoResizeClientName);
}

if (deleteApptBtn) {
    deleteApptBtn.addEventListener('click', () => {
        if (!deleteApptPrimed) {
            deleteApptPrimed = true;
            deleteApptBtn.textContent = 'Press again to delete';
            deleteApptBtn.classList.add('delete-confirm');

            deleteApptResetTimer = setTimeout(() => {
                resetDeleteApptButton();
            }, 3500);
            return;
        }

        resetDeleteApptButton();

        const id = document.getElementById('appt-id').value;
        if (!id) return;
        appointments = appointments.filter(a => String(a.id) !== String(id));
        saveAppointments();
        appointmentForm.reset();
        if (clientNameInput) {
            clientNameInput.style.height = '';
        }
        renderDailyAppointments();
        renderCalendar();
        showDailyFromFormWithPopOut();
    });
}

appointmentForm.addEventListener('submit', async function (event) {

    event.preventDefault();
    resetDeleteApptButton();


    const selectedServices = [];
    const checkboxes = document.querySelectorAll('input[name="service"]:checked');
    checkboxes.forEach(box => selectedServices.push(box.value));

    if (selectedServices.length === 0) {
        alert("Please select the services.");
        return;
    }

    const apptId = document.getElementById('appt-id').value;
    const clientName = document.getElementById('client-name').value;
    const date = document.getElementById('appt-date').value;
    const time = document.getElementById('appt-time').value;
    const peopleCount = document.querySelector('input[name="people"]:checked').value;

    if (apptId) {
        const existingAppt = getAppointmentById(apptId);
        if (existingAppt) {
            existingAppt.clientName = clientName;
            existingAppt.date = date;
            existingAppt.time = time;
            existingAppt.services = selectedServices;
            existingAppt.peopleCount = peopleCount;
            currentSelectedDate = existingAppt.date;
        }
    } else {
        const appointmentData = {
            id: Date.now(),
            clientName: clientName,
            date: date,
            time: time,
            duration: 15,
            services: selectedServices,
            peopleCount: peopleCount
        };
        appointments.push(appointmentData);
        currentSelectedDate = appointmentData.date;
    }

    saveAppointments();
    appointmentForm.reset();
    if (clientNameInput) {
        clientNameInput.style.height = '';
    }
    renderDailyAppointments();
    renderCalendar();
    resetDailyScroll();
    showDailyFromFormWithPopOut();
});

function renderDailyAppointments() {
    dailyListContainer.innerHTML = '';
    if (currentSelectedDate) {
        updateDailyHeader(new Date(currentSelectedDate + 'T00:00:00'), currentSelectedDate, false);
    }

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
        const timeLabel = minute === 0 ? `${displayHour} ${amPm}` : `${displayHour}:${displayMinute}`;
        const ariaTimeLabel = minute === 0 ? `${displayHour} ${amPm}` : `${displayHour}:${displayMinute} ${amPm}`;

        const labelClass = minute === 0 ? 'time-label top-hour-label' : 'time-label interval-label';
        timelineHTML += `<div class="${labelClass}" style="top: ${topPosition + 30}px">${timeLabel}</div>`;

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


        const colorClass = getAppointmentColorClass(appt);
        const pastClass = isPastAppointment(appt) ? ' visual-block-past' : '';

        timelineHTML += `
            <button type="button" class="visual-block ${colorClass}${pastClass}" data-appointment-id="${escapeAttribute(String(appt.id))}" style="top: ${topPx}px; height: ${heightPx}px;" onclick="openEditAppointmentForm(this.dataset.appointmentId)">
                <div class="visual-block-title"><strong>${escapeHtml(appt.clientName)}</strong></div>
                <div class="visual-block-meta">${escapeHtml(appt.services.join(', '))}</div>
            </button>
        `;
    });

    timelineHTML += `</div>`;

    dailyListContainer.innerHTML = timelineHTML;
    autoShrinkVisualBlockText();
}

function autoShrinkVisualBlockText() {
    // Defer until after the daily view is made visible (display:block),
    // otherwise clientWidth is 0 and everything shrinks to min size.
    setTimeout(() => {
        const blocks = dailyListContainer.querySelectorAll('.visual-block');
        blocks.forEach(block => {
            const title = block.querySelector('.visual-block-title');
            const meta = block.querySelector('.visual-block-meta');
            const availableWidth = block.clientWidth - 21; // padding + border
            if (availableWidth <= 0) return;

            [title, meta].forEach(el => {
                if (!el) return;
                // Reset to default size first
                el.style.fontSize = '';
                // Check if content overflows
                if (el.scrollWidth > availableWidth) {
                    const defaultSize = el === title ? 22 : 15;
                    const minSize = el === title ? 12 : 10;
                    const ratio = availableWidth / el.scrollWidth;
                    const newSize = Math.max(minSize, Math.floor(defaultSize * ratio));
                    el.style.fontSize = newSize + 'px';
                }
            });
        });
    }, 0);
}




function changeMonth(direction) {

    currentDate.setMonth(currentDate.getMonth() + direction);



    const calendarContainer = document.getElementById('calendar-view');


    calendarContainer.classList.remove('slide-in-right', 'slide-in-left');


    void calendarContainer.offsetWidth;

    const slideClass = direction === 1 ? 'slide-in-right' : 'slide-in-left';
    calendarContainer.classList.add(slideClass);
    const onSlideEnd = () => {
        calendarContainer.classList.remove(slideClass);
        calendarContainer.removeEventListener('animationend', onSlideEnd);
    };
    calendarContainer.addEventListener('animationend', onSlideEnd);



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

    updateDailyHeader(currentDateObj, currentSelectedDate, true);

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


    resetDailyScroll();


    if (dailyViewContent) {
        dailyViewContent.style.transition = '';
        dailyViewContent.style.transform = '';
    }
}



prevDayBtn.addEventListener('click', () => changeDailyViewDay(-1));
nextDayBtn.addEventListener('click', () => changeDailyViewDay(1));
if (dailyPrevHint) {
    dailyPrevHint.addEventListener('click', () => changeDailyViewDay(-1));
}
if (dailyNextHint) {
    dailyNextHint.addEventListener('click', () => changeDailyViewDay(1));
}
