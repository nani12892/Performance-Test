// ============================================================
// DOM REFERENCES
// ============================================================
const form              = document.getElementById('signup-form');
const signupCard        = document.getElementById('signup-card');
const successCard       = document.getElementById('success-card');
const successMessage    = document.getElementById('success-message');
const btnSubmit         = document.getElementById('btn-submit');

const usernameInput     = document.getElementById('username');
const emailInput        = document.getElementById('email');
const passwordInput     = document.getElementById('password');
const confirmPwInput    = document.getElementById('confirm-password');

const errorUsername      = document.getElementById('error-username');
const errorEmail         = document.getElementById('error-email');
const errorPassword      = document.getElementById('error-password');
const errorConfirmPw     = document.getElementById('error-confirm-password');

const togglePwBtn        = document.getElementById('toggle-password');
const strengthBar        = document.getElementById('strength-bar');
const strengthLabel      = document.getElementById('strength-label');

// ============================================================
// PASSWORD VISIBILITY TOGGLE
// ============================================================
togglePwBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';

    const eyeOpen   = togglePwBtn.querySelector('.eye-open');
    const eyeClosed = togglePwBtn.querySelector('.eye-closed');
    eyeOpen.style.display   = isHidden ? 'none'  : 'block';
    eyeClosed.style.display = isHidden ? 'block' : 'none';
});

// ============================================================
// PASSWORD STRENGTH METER
// ============================================================
passwordInput.addEventListener('input', () => {
    const val = passwordInput.value;
    let score = 0;

    if (val.length >= 8)                             score++;
    if (val.length >= 12)                            score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val))      score++;
    if (/\d/.test(val))                              score++;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(val)) score++;

    const pct   = (score / 5) * 100;
    const colors = ['#f43f5e', '#f59e0b', '#f59e0b', '#10b981', '#10b981'];
    const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];

    strengthBar.style.width      = pct + '%';
    strengthBar.style.background = colors[score - 1] || 'transparent';
    strengthLabel.textContent    = val.length > 0 ? labels[score - 1] || '' : '';
    strengthLabel.style.color    = colors[score - 1] || 'var(--clr-text-muted)';
});

// ============================================================
// CLIENT-SIDE VALIDATION HELPERS
// ============================================================
function clearErrors() {
    document.querySelectorAll('.form-group').forEach((g) => g.classList.remove('has-error'));
    errorUsername.textContent = '';
    errorEmail.textContent = '';
    errorPassword.textContent = '';
    errorConfirmPw.textContent = '';
}

function setError(groupId, msgEl, message) {
    document.getElementById(groupId).classList.add('has-error');
    msgEl.textContent = message;
}

function validateClient() {
    clearErrors();
    let valid = true;
    const uname = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const pw    = passwordInput.value;
    const cpw   = confirmPwInput.value;

    // Username
    if (!uname) {
        setError('group-username', errorUsername, 'Username is required.');
        valid = false;
    } else if (uname.length < 3 || uname.length > 20) {
        setError('group-username', errorUsername, 'Must be 3–20 characters.');
        valid = false;
    }

    // Email
    if (!email) {
        setError('group-email', errorEmail, 'Email is required.');
        valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('group-email', errorEmail, 'Enter a valid email address.');
        valid = false;
    }

    // Password
    if (!pw) {
        setError('group-password', errorPassword, 'Password is required.');
        valid = false;
    } else if (pw.length < 8) {
        setError('group-password', errorPassword, 'At least 8 characters.');
        valid = false;
    } else {
        const hasNum     = /\d/.test(pw);
        const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pw);
        if (!hasNum || !hasSpecial) {
            setError('group-password', errorPassword, 'Must include 1 number and 1 special character.');
            valid = false;
        }
    }

    // Confirm password (client-side only – DEFECT: server doesn't check this)
    if (pw !== cpw) {
        setError('group-confirm-password', errorConfirmPw, 'Passwords do not match.');
        valid = false;
    }

    return valid;
}

// ============================================================
// FORM SUBMISSION
// ============================================================
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!validateClient()) return;

    // Show loading state
    btnSubmit.classList.add('loading');
    btnSubmit.disabled = true;

    try {
        const res = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: usernameInput.value.trim(),
                email: emailInput.value.trim(),
                password: passwordInput.value,
                confirmPassword: confirmPwInput.value
            })
        });

        const data = await res.json();

        if (!res.ok) {
            // Map server errors back to fields
            clearErrors();
            (data.errors || []).forEach((msg) => {
                const lower = msg.toLowerCase();
                if (lower.includes('username'))      setError('group-username', errorUsername, msg);
                else if (lower.includes('email'))    setError('group-email', errorEmail, msg);
                else if (lower.includes('password')) setError('group-password', errorPassword, msg);
            });
            return;
        }

        // Success → show success card
        successMessage.textContent = data.message;
        signupCard.classList.add('hidden');
        successCard.classList.remove('hidden');

    } catch (err) {
        alert('Network error – please try again.');
        console.error(err);
    } finally {
        btnSubmit.classList.remove('loading');
        btnSubmit.disabled = false;
    }
});

// ============================================================
// Inline validation on blur
// ============================================================
usernameInput.addEventListener('blur', () => {
    const v = usernameInput.value.trim();
    if (v && (v.length < 3 || v.length > 20)) {
        setError('group-username', errorUsername, 'Must be 3–20 characters.');
    } else {
        document.getElementById('group-username').classList.remove('has-error');
        errorUsername.textContent = '';
    }
});

emailInput.addEventListener('blur', () => {
    const v = emailInput.value.trim();
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        setError('group-email', errorEmail, 'Enter a valid email address.');
    } else {
        document.getElementById('group-email').classList.remove('has-error');
        errorEmail.textContent = '';
    }
});

confirmPwInput.addEventListener('blur', () => {
    if (confirmPwInput.value && confirmPwInput.value !== passwordInput.value) {
        setError('group-confirm-password', errorConfirmPw, 'Passwords do not match.');
    } else {
        document.getElementById('group-confirm-password').classList.remove('has-error');
        errorConfirmPw.textContent = '';
    }
});
