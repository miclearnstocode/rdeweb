const SUBMITTER_ROLE_LABELS = {
    research_chair: 'Research Chair',
    center_director: 'Center Director',
    extension_chair: 'Extension Chair',
    faculty: 'Faculty'
};

const STATUS_STYLES = {
    pending: { label: 'Pending Review', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
    accepted: { label: 'Accepted', bg: '#dcfce7', color: '#166534', border: '#bbf7d0' },
    rejected: { label: 'Rejected', bg: '#fee2e2', color: '#991b1b', border: '#fecaca' }
};

const BUTTON_VARIANTS = {
    primary: { border: '#1d4ed8', bg: '#1d4ed8', color: '#ffffff' },
    accept: { border: '#16a34a', bg: '#16a34a', color: '#ffffff' },
    danger: { border: '#dc2626', bg: '#dc2626', color: '#ffffff' },
    dangerOutline: { border: '#fca5a5', bg: '#ffffff', color: '#b91c1c' },
    secondary: { border: '#cbd5e1', bg: '#ffffff', color: '#334155' }
};

export function formatSubmitterRole(role) {
    return SUBMITTER_ROLE_LABELS[role] || 'Faculty';
}

export function createReviewButton(text, variant = 'secondary') {
    const style = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.secondary;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    Object.assign(button.style, {
        padding: '8px 14px',
        border: `1px solid ${style.border}`,
        borderRadius: '8px',
        backgroundColor: style.bg,
        color: style.color,
        fontWeight: '600',
        fontSize: '13px',
        cursor: 'pointer',
        fontFamily: 'inherit',
        transition: 'opacity 0.15s ease'
    });
    return button;
}

export function createStatusBadge(statusKey) {
    const cfg = STATUS_STYLES[statusKey] || {
        label: statusKey || 'Unknown',
        bg: '#f1f5f9',
        color: '#475569',
        border: '#cbd5e1'
    };
    const badge = document.createElement('span');
    badge.textContent = cfg.label;
    Object.assign(badge.style, {
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 10px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: '600',
        backgroundColor: cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`,
        whiteSpace: 'nowrap'
    });
    return badge;
}

export function createRoleBadge(role) {
    const badge = document.createElement('span');
    badge.textContent = formatSubmitterRole(role);
    Object.assign(badge.style, {
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: '6px',
        backgroundColor: '#eff6ff',
        color: '#1d4ed8',
        fontWeight: '600',
        fontSize: '12px',
        whiteSpace: 'nowrap'
    });
    return badge;
}

export function createRejectionReasonBanner(reason, compact = false) {
    const box = document.createElement('div');
    Object.assign(box.style, {
        marginTop: compact ? '6px' : '12px',
        padding: compact ? '6px 8px' : '10px 14px',
        borderRadius: compact ? '8px' : '10px',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        color: '#991b1b',
        fontSize: compact ? '12px' : '13px',
        lineHeight: '1.45',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere'
    });
    const strong = document.createElement('strong');
    strong.textContent = 'Rejection reason: ';
    const text = document.createElement('span');
    text.textContent = reason;
    box.append(strong, text);
    return box;
}

export function createStatusFilterBar({ items = [], getStatus = (item) => item.status, activeFilter = 'all', onChange }) {
    const bar = document.createElement('div');
    Object.assign(bar.style, {
        display: 'flex',
        gap: '8px',
        flexWrap: 'wrap'
    });

    const counts = {
        all: items.length,
        pending: items.filter((item) => getStatus(item) === 'pending').length,
        accepted: items.filter((item) => getStatus(item) === 'accepted').length,
        rejected: items.filter((item) => getStatus(item) === 'rejected').length
    };

    const tabs = [
        ['all', 'All'],
        ['pending', 'Pending'],
        ['accepted', 'Accepted'],
        ['rejected', 'Rejected']
    ];

    tabs.forEach(([key, label]) => {
        const active = activeFilter === key;
        const pill = createReviewButton(`${label} (${counts[key]})`, active ? 'primary' : 'secondary');
        Object.assign(pill.style, {
            borderRadius: '999px',
            padding: '6px 14px',
            fontSize: '12.5px'
        });
        pill.addEventListener('click', () => {
            if (typeof onChange === 'function') onChange(key);
        });
        bar.append(pill);
    });

    return bar;
}

/**
 * Reusable Accept / Reject with attached reason control for any submission item.
 */
export function createReviewActions({
    onAccept,
    onReject,
    acceptLabel = 'Accept Report',
    rejectLabel = 'Reject with Reason',
    confirmLabel = 'Confirm Rejection',
    placeholder = 'Explain what needs to be corrected or why this submission is rejected…',
    compact = false
} = {}) {
    const container = document.createElement('div');
    Object.assign(container.style, {
        marginTop: compact ? '8px' : '14px'
    });

    const actions = document.createElement('div');
    Object.assign(actions.style, {
        display: 'flex',
        gap: '8px',
        flexWrap: 'wrap'
    });

    const acceptBtn = createReviewButton(acceptLabel, 'accept');
    const rejectBtn = createReviewButton(rejectLabel, 'dangerOutline');
    if (compact) {
        acceptBtn.style.padding = '6px 10px';
        acceptBtn.style.fontSize = '12px';
        rejectBtn.style.padding = '6px 10px';
        rejectBtn.style.fontSize = '12px';
    }

    const rejectionForm = document.createElement('form');
    rejectionForm.hidden = true;
    Object.assign(rejectionForm.style, {
        display: 'grid',
        gap: '10px',
        marginTop: '10px',
        padding: compact ? '10px' : '14px',
        borderRadius: '10px',
        backgroundColor: '#fff5f5',
        border: '1px solid #fecaca'
    });

    const reasonLabel = document.createElement('label');
    reasonLabel.textContent = 'Reason for rejection (required)';
    Object.assign(reasonLabel.style, {
        fontWeight: '600',
        fontSize: compact ? '12px' : '13px',
        color: '#991b1b'
    });

    const reasonInput = document.createElement('textarea');
    reasonInput.name = 'reason';
    reasonInput.required = true;
    reasonInput.maxLength = 2000;
    reasonInput.rows = compact ? 2 : 3;
    reasonInput.placeholder = placeholder;
    reasonInput.setAttribute('aria-label', 'Reason for rejection');
    Object.assign(reasonInput.style, {
        width: '100%',
        boxSizing: 'border-box',
        padding: '9px 12px',
        border: '1px solid #fca5a5',
        borderRadius: '8px',
        backgroundColor: '#ffffff',
        color: '#0f172a',
        fontFamily: 'inherit',
        fontSize: compact ? '12.5px' : '13.5px'
    });

    const formButtons = document.createElement('div');
    Object.assign(formButtons.style, {
        display: 'flex',
        gap: '8px',
        flexWrap: 'wrap'
    });

    const confirmBtn = createReviewButton(confirmLabel, 'danger');
    confirmBtn.type = 'submit';
    const cancelBtn = createReviewButton('Cancel', 'secondary');
    if (compact) {
        confirmBtn.style.padding = '6px 10px';
        confirmBtn.style.fontSize = '12px';
        cancelBtn.style.padding = '6px 10px';
        cancelBtn.style.fontSize = '12px';
    }

    const setBusy = (busy) => {
        acceptBtn.disabled = busy;
        rejectBtn.disabled = busy;
        confirmBtn.disabled = busy;
        cancelBtn.disabled = busy;
    };

    acceptBtn.addEventListener('click', async () => {
        if (typeof onAccept !== 'function') return;
        setBusy(true);
        try {
            await onAccept();
        } finally {
            setBusy(false);
        }
    });

    rejectBtn.addEventListener('click', () => {
        rejectionForm.hidden = !rejectionForm.hidden;
        if (!rejectionForm.hidden) reasonInput.focus();
    });

    cancelBtn.addEventListener('click', () => {
        rejectionForm.hidden = true;
        rejectionForm.reset();
    });

    rejectionForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const reason = reasonInput.value.trim();
        if (!reason || typeof onReject !== 'function') return;
        setBusy(true);
        try {
            await onReject(reason);
        } finally {
            setBusy(false);
        }
    });

    formButtons.append(confirmBtn, cancelBtn);
    rejectionForm.append(reasonLabel, reasonInput, formButtons);
    actions.append(acceptBtn, rejectBtn);
    container.append(actions, rejectionForm);

    return container;
}
