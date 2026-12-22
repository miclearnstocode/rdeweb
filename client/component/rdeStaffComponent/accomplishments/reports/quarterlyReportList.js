const endpoint = '/accomplishment-report-submissions';

function element(tag, text = '', style = {}) {
    const node = document.createElement(tag);
    node.textContent = text;
    Object.assign(node.style, style);
    return node;
}

function button(text, primary = false) {
    const node = element('button', text, {
        border: '1px solid ' + (primary ? '#1d4ed8' : '#cbd5e1'),
        borderRadius: '6px',
        padding: '7px 10px',
        cursor: 'pointer',
        background: primary ? '#1d4ed8' : '#fff',
        color: primary ? '#fff' : '#1e293b'
    });
    node.type = 'button';
    return node;
}

async function request(action, data = new FormData()) {
    data.set('action', action);
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        body: data
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || 'The report request failed.');
    return result;
}

function reportDetails(report) {
    const details = element('details');
    const summary = element('summary', report.title || 'Report details');
    details.append(summary);
    details.addEventListener('toggle', async () => {
        if (!details.open || details.dataset.loaded) return;
        details.dataset.loaded = 'true';
        const content = element('div', 'Loading report details…', { marginTop: '8px' });
        details.append(content);
        try {
            const form = new FormData();
            form.set('id', report.id);
            const result = await request('detail', form);
            const fields = element('dl', '', { margin: '0' });
            for (const [key, value] of result.fields || []) {
                fields.append(
                    element('dt', key, { fontWeight: '600', marginTop: '8px' }),
                    element('dd', value, { margin: '2px 0 0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' })
                );
            }
            content.replaceChildren(fields);
            for (const file of result.attachments || []) {
                const download = button('Download ' + file.name);
                download.addEventListener('click', () => {
                    const bytes = Uint8Array.from(atob(file.content), character => character.charCodeAt(0));
                    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
                    const link = element('a');
                    link.href = url;
                    link.download = file.name;
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                });
                content.append(download);
            }
        } catch (error) {
            content.textContent = error.message;
            delete details.dataset.loaded;
        }
    });
    return details;
}

export function quarterlyReportList(category, title, onReviewed = () => {}) {
    const section = element('section', '', {
        padding: '20px',
        background: '#fff',
        color: '#0f172a',
        overflow: 'auto'
    });
    const heading = element('h2', title + ' - Quarterly Reports', {
        margin: '0 0 16px',
        fontSize: '1.25rem'
    });
    const status = element('p', '', { minHeight: '1.5em', color: '#475569' });
    status.setAttribute('role', 'status');
    const table = element('table', '', { width: '100%', borderCollapse: 'collapse', background: '#fff' });
    const head = element('thead');
    const headerRow = element('tr');
    for (const label of ['Report', 'Reporting period', 'Submitter', 'Status', 'Review']) {
        headerRow.append(element('th', label, {
            padding: '10px',
            textAlign: 'left',
            borderBottom: '1px solid #cbd5e1'
        }));
    }
    head.append(headerRow);
    const body = element('tbody');
    table.append(head, body);
    section.append(heading, status, table);

    const render = reports => {
        if (!reports.length) {
            const row = element('tr');
            const cell = element('td', 'No quarterly reports submitted.', {
                padding: '12px',
                borderBottom: '1px solid #e2e8f0'
            });
            cell.colSpan = 5;
            row.append(cell);
            body.replaceChildren(row);
            return;
        }

        body.replaceChildren(...reports.map(report => {
            const row = element('tr');
            const role = report.submitter_role === 'research_chair' ? 'Research Chair' : 'Faculty';
            const cells = [
                reportDetails(report),
                element('td', report.reporting_period),
                element('td', `${report.submitter_name} (${role})`),
                element('td', { pending: 'Pending review', accepted: 'Accepted', rejected: 'Rejected' }[report.status] ?? report.status),
                element('td')
            ];
            for (const cell of cells) {
                Object.assign(cell.style, {
                    padding: '10px',
                    verticalAlign: 'top',
                    borderBottom: '1px solid #e2e8f0'
                });
                row.append(cell);
            }

            if (report.status === 'pending') {
                const actions = cells[4];
                const accept = button('Accept', true);
                const reject = button('Reject');
                const rejectionForm = element('form', '', { marginTop: '8px' });
                rejectionForm.hidden = true;
                const reason = element('textarea');
                reason.name = 'reason';
                reason.required = true;
                reason.maxLength = 2000;
                reason.placeholder = 'Reason for rejection';
                reason.setAttribute('aria-label', 'Reason for rejection');
                const confirm = button('Confirm rejection', true);
                confirm.type = 'submit';
                rejectionForm.append(reason, confirm);

                const review = async (decision, data = new FormData()) => {
                    accept.disabled = reject.disabled = confirm.disabled = true;
                    status.textContent = '';
                    data.set('id', report.id);
                    data.set('decision', decision);
                    try {
                        const result = await request('review', data);
                        status.textContent = result.message;
                        await load();
                        await onReviewed();
                    } catch (error) {
                        status.textContent = error.message;
                    } finally {
                        accept.disabled = reject.disabled = confirm.disabled = false;
                    }
                };

                accept.addEventListener('click', () => review('accepted'));
                reject.addEventListener('click', () => {
                    rejectionForm.hidden = !rejectionForm.hidden;
                    if (!rejectionForm.hidden) reason.focus();
                });
                rejectionForm.addEventListener('submit', event => {
                    event.preventDefault();
                    review('rejected', new FormData(rejectionForm));
                });
                actions.append(accept, reject, rejectionForm);
            }
            return row;
        }));
    };

    async function load() {
        status.textContent = 'Loading quarterly reports…';
        try {
            const result = await request('list');
            const reports = (result.reports || []).filter(report => report.category === category);
            render(reports);
            status.textContent = reports.length + (reports.length === 1 ? ' report' : ' reports');
        } catch (error) {
            status.textContent = error.message;
            body.replaceChildren();
        }
    }

    load();
    return section;
}
