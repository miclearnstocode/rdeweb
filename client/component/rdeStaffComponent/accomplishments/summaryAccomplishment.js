import { $, Waiting } from "../../../lib/lib.js";
import {
    createRejectionReasonBanner,
    createReviewActions,
    createRoleBadge,
    createStatusBadge,
    createStatusFilterBar
} from "../../otherComponent/submissionReview.js";
import { onGoingResearch } from "./reports/onGoingRes.js";
import { completedResearch } from "./reports/completedRes.js";
import { conductedResearch } from "./reports/conductedRes.js";
import { trainingsAttended } from "./reports/trainingAttendedRes.js";
import { igpResearch } from "./reports/igpRes.js";
import { participationResearch } from "./reports/participationRes.js";
import { facilitiesImprovement } from "./reports/facilitiesImprovement.js";
import { facultyPresentation } from "./reports/presentationsRes.js";
import { publicationResearch } from "./reports/publicationRes.js";
import { citationsResearch } from "./reports/citationsRes.js";
import { PatentUM } from "./reports/ipAssets.js";

import { onGoingResearch as submitter_onGoingResearch, reportSubmitter } from '../../centerDirectorComponent/accomplishments/reports/onGoingRes.js';
import { completedResearch as submitter_completedResearch } from '../../centerDirectorComponent/accomplishments/reports/completedRes.js';
import { conductedResearch as submitter_conductedResearch } from '../../centerDirectorComponent/accomplishments/reports/conductedRes.js';
import { trainingsAttended as submitter_trainingsAttended } from '../../centerDirectorComponent/accomplishments/reports/trainingAttendedRes.js';
import { igpResearch as submitter_igpResearch } from '../../centerDirectorComponent/accomplishments/reports/igpRes.js';
import { participationResearch as submitter_participationResearch } from '../../centerDirectorComponent/accomplishments/reports/participationRes.js';
import { facilitiesImprovement as submitter_facilitiesImprovement } from '../../centerDirectorComponent/accomplishments/reports/facilitiesImprovement.js';
import { facultyPresentation as submitter_facultyPresentation } from '../../centerDirectorComponent/accomplishments/reports/presentationsRes.js';
import { publicationResearch as submitter_publicationResearch } from '../../centerDirectorComponent/accomplishments/reports/publicationRes.js';
import { citationsResearch as submitter_citationsResearch } from '../../centerDirectorComponent/accomplishments/reports/citationsRes.js';
import { PatentUM as submitter_PatentUM } from '../../centerDirectorComponent/accomplishments/reports/ipAssets.js';

const submitterReports = {
    ongoingResearch: ['ongoing', submitter_onGoingResearch],
    completedResearch: ['completed', submitter_completedResearch],
    conductedResearch: ['conducted', submitter_conductedResearch],
    trainingsAttended: ['attended', submitter_trainingsAttended],
    igpResearch: ['igp', submitter_igpResearch],
    participationResearch: ['participation', submitter_participationResearch],
    facilitiesImprovement: ['facilities', submitter_facilitiesImprovement],
    facultyPresentation: ['presentations', submitter_facultyPresentation],
    publicationResearch: ['publications', submitter_publicationResearch],
    citationsResearch: ['citations', submitter_citationsResearch],
    ipAssets: ['ip', submitter_PatentUM]
};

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
        borderRadius: '8px', padding: '8px 14px', cursor: 'pointer',
        background: primary ? '#1d4ed8' : '#fff', color: primary ? '#fff' : '#1e293b'
    });
    node.type = 'button';
    return node;
}

function field(label, name, maxLength, multiline = false) {
    const wrapper = element('label', label, { display: 'grid', gap: '6px', fontWeight: '600' });
    const input = element(multiline ? 'textarea' : 'input', '', {
        padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px',
        color: '#0f172a', background: '#fff', width: '100%', minWidth: '0'
    });
    input.name = name;
    input.required = true;
    input.maxLength = maxLength;
    if (multiline) input.rows = 4;
    wrapper.append(input);
    return wrapper;
}

async function request(action, data = new FormData()) {
    data.set('action', action);
    const response = await fetch(endpoint, {
        method: 'POST', headers: { 'X-Requested-With': 'XMLHttpRequest' }, body: data
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || 'The report request failed.');
    return result;
}

function reportDetails(report, summaryLabel = 'Report details and attachments') {
    const details = element('details');
    details.append(element('summary', 'Report details'), element('p', report.details, {
        whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'
    }));
    if (report.category) {
        details.replaceChildren(element('summary', summaryLabel));
        details.addEventListener('toggle', async () => {
            if (!details.open || details.dataset.loaded) return;
            details.dataset.loaded = 'true';
            const content = element('div', 'Loading report…', { marginTop: '8px' });
            details.append(content);
            try {
                const form = new FormData();
                form.set('id', report.id);
                const payload = await request('detail', form);
                const fields = element('dl', '', { margin: '0', overflowWrap: 'anywhere' });
                for (const [key, value] of payload.fields) {
                    const label = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\[\]]/g, ' ').trim();
                    fields.append(element('dt', label, { textTransform: 'capitalize' }),
                        element('dd', value, { whiteSpace: 'pre-wrap' }));
                }
                content.replaceChildren(fields);
                for (const file of payload.attachments) {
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
                details.addEventListener('toggle', () => content.remove(), { once: true });
            }
        });
    }
    return details;
}

function ReportHistory(onReviewed = null) {
    const page = element('section', '', {
        height: '100%', minHeight: '0', overflow: 'auto', padding: '24px',
        colorScheme: 'light', background: '#f8fafc', color: '#0f172a', fontFamily: 'Inter, Segoe UI, sans-serif'
    });
    const status = element('p', '', {
        margin: '12px 0', fontSize: '13.5px', color: '#475569', minHeight: '20px'
    });
    status.setAttribute('role', 'status');
    const filterBar = element('div', '', {
        display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px'
    });
    const list = element('div', '', { display: 'grid', gap: '14px' });
    const refresh = button('Refresh reports');
    Object.assign(refresh.style, { fontWeight: '600', fontSize: '13px' });
    const heading = element('header', '', {
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap',
        paddingBottom: '16px', borderBottom: '1px solid #e2e8f0'
    });
    const headingGroup = element('div', '', { display: 'grid', gap: '4px' });
    const headingText = element('h2', 'Submitted Accomplishment Reports', {
        fontSize: '1.3rem', fontWeight: '700', margin: '0', color: '#0f172a'
    });
    const headingSub = element('p', 'Review submissions from Research Chairs, Extension Chairs, Center Directors, and Faculty.', {
        fontSize: '13px', margin: '0', color: '#64748b'
    });
    headingGroup.append(headingText, headingSub);
    const navigation = element('div', '', { display: 'flex', gap: '8px', flexWrap: 'wrap' });
    navigation.append(refresh);
    heading.append(headingGroup, navigation);
    page.append(heading, filterBar, status);

    let reports = [];
    let activeFilter = 'all';
    let latestLoad = 0;

    const run = async (control, task) => {
        control.disabled = true;
        status.textContent = '';
        try {
            await task();
        } catch (error) {
            status.textContent = error.message;
        } finally {
            control.disabled = false;
        }
    };

    const renderReport = (report) => {
        const card = element('article', '', {
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '18px 20px',
            background: '#ffffff',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
        });
        const topRow = element('div', '', {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '10px'
        });
        const title = element('h3', report.title, {
            fontSize: '1.02rem', fontWeight: '700', margin: '0', color: '#0f172a', overflowWrap: 'anywhere'
        });
        topRow.append(title, createStatusBadge(report.status));

        const meta = element('div', '', {
            display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center',
            marginBottom: '12px', fontSize: '13px', color: '#475569'
        });

        const rolePill = createRoleBadge(report.submitter_role);
        meta.append(
            element('strong', report.submitter_name || 'Unknown', { color: '#1e293b' }),
            rolePill,
            element('span', '· ' + (report.category ? report.category.toUpperCase() + ' · ' : '') + report.reporting_period)
        );

        card.append(topRow, meta, reportDetails(report));

        if (report.rejection_reason) {
            card.append(createRejectionReasonBanner(report.rejection_reason));
        }

        if (report.status === 'pending') {
            const save = async (decision, reason = '') => {
                const data = new FormData();
                data.set('id', report.id);
                data.set('decision', decision);
                if (reason) data.set('reason', reason);
                status.textContent = '';
                try {
                    const result = await request('review', data);
                    await loadReports(result.message);
                    if (typeof onReviewed === 'function') onReviewed();
                } catch (error) {
                    status.textContent = error.message;
                }
            };
            card.append(createReviewActions({
                onAccept: () => save('accepted'),
                onReject: (reason) => save('rejected', reason)
            }));
        }
        return card;
    };

    const renderFilters = () => {
        filterBar.replaceChildren(createStatusFilterBar({
            items: reports,
            getStatus: (r) => r.status,
            activeFilter,
            onChange: (key) => {
                activeFilter = key;
                renderFilters();
                renderList();
            }
        }));
    };

    const renderList = () => {
        const visible = activeFilter === 'all' ? reports : reports.filter(r => r.status === activeFilter);
        list.replaceChildren(...visible.map(renderReport));
        if (!visible.length) {
            list.append(element('p', activeFilter === 'all' ? 'No reports submitted yet.' : `No ${activeFilter} reports.`, {
                color: '#64748b', padding: '24px', textAlign: 'center', background: '#fff',
                borderRadius: '12px', border: '1px dashed #cbd5e1'
            }));
        }
    };

    async function loadReports(message = '') {
        const load = ++latestLoad;
        status.textContent = message || 'Loading reports…';
        const result = await request('list');
        if (load !== latestLoad) return;
        reports = result.reports || [];
        renderFilters();
        renderList();
        status.textContent = message;
    }

    page.append(list);
    refresh.addEventListener('click', () => run(refresh, loadReports));
    run(refresh, loadReports);
    return page;
}

function parseSubmittedFields(formFieldsJson) {
    const map = new Map();
    if (!formFieldsJson) return map;
    let pairs = [];
    try {
        pairs = typeof formFieldsJson === 'string' ? JSON.parse(formFieldsJson) : formFieldsJson;
    } catch {
        return map;
    }
    if (!Array.isArray(pairs)) return map;
    for (const pair of pairs) {
        if (!Array.isArray(pair) || pair.length < 2) continue;
        const normKey = String(pair[0]).toLowerCase().replace(/[^a-z0-9]/g, '');
        const val = String(pair[1] ?? '').trim();
        if (!normKey || !val) continue;
        map.set(normKey, map.has(normKey) ? map.get(normKey) + ', ' + val : val);
    }
    return map;
}

function resolveFieldValue(fieldMap, headerName) {
    const normHeader = headerName.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!normHeader) return '';
    if (fieldMap.has(normHeader)) return fieldMap.get(normHeader);

    const aliases = {
        researchers: ['researcher', 'authors', 'author', 'proponents', 'proponent', 'faculty', 'presenters', 'presenter', 'nameoffaculty', 'participant', 'participants'],
        authors: ['author', 'researchers', 'researcher', 'faculty'],
        datestarted: ['startdate', 'from', 'datefrom'],
        datecompleted: ['completeddate', 'enddate', 'dateto', 'completiondate'],
        duration: ['period', 'timeframe'],
        budget: ['amount', 'cost', 'approvedbudget', 'totalbudget', 'projectcost'],
        fundsource: ['fundingsource', 'sourceoffunds', 'sourceoffund', 'fundingagency'],
        venue: ['location', 'place', 'conferencevenue'],
        date: ['dateconducted', 'dateattended', 'publicationdate', 'datepublished', 'datepresented', 'dategranted', 'datefiled'],
        title: ['programprojectstudytitle', 'researchtitle', 'projecttitle', 'activitytitle', 'titleofpaper', 'titleoftraining'],
        type: ['category', 'classification', 'papertype', 'iptype', 'nature'],
        journal: ['journalname', 'publication', 'publisher'],
        beneficiaries: ['beneficiary', 'targetbeneficiaries'],
        remarks: ['notes', 'description', 'comments']
    };

    const candidates = aliases[normHeader] || [];
    for (const key of candidates) {
        if (fieldMap.has(key)) return fieldMap.get(key);
    }
    for (const [key, val] of fieldMap.entries()) {
        if (normHeader.includes(key) || key.includes(normHeader)) {
            return val;
        }
    }
    return '';
}

async function openEmbeddedFileModal(report, triggerBtn = null) {
    if (triggerBtn) {
        triggerBtn.disabled = true;
        triggerBtn.textContent = 'Loading…';
    }
    try {
        const form = new FormData();
        form.set('id', report.id);
        const payload = await request('detail', form);
        const attachments = Array.isArray(payload.attachments) ? payload.attachments : [];

        const overlay = document.createElement('div');
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            zIndex: '10060',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
        });

        const dialog = document.createElement('div');
        Object.assign(dialog.style, {
            width: 'min(1080px, 95vw)',
            height: 'min(860px, 90vh)',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(15, 23, 42, 0.3)',
            fontFamily: 'Inter, Segoe UI, sans-serif'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '14px 20px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc'
        });

        const titleWrap = document.createElement('div');
        const heading = element('h3', report.title || 'Attached File', {
            margin: '0',
            fontSize: '15px',
            fontWeight: '700',
            color: '#0f172a'
        });
        const subtitle = element('p', attachments.length ? `${attachments.length} attached ${attachments.length === 1 ? 'file' : 'files'}` : 'No files attached', {
            margin: '2px 0 0',
            fontSize: '12.5px',
            color: '#64748b'
        });
        titleWrap.append(heading, subtitle);

        const headerActions = document.createElement('div');
        Object.assign(headerActions.style, { display: 'flex', alignItems: 'center', gap: '8px' });
        const downloadLink = document.createElement('a');
        downloadLink.textContent = 'Download';
        Object.assign(downloadLink.style, {
            padding: '7px 12px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            color: '#1e293b',
            fontSize: '12.5px',
            fontWeight: '600',
            textDecoration: 'none',
            display: attachments.length ? 'inline-block' : 'none'
        });
        const closeBtn = button('Close');
        Object.assign(closeBtn.style, { fontSize: '12.5px', fontWeight: '600' });
        closeBtn.addEventListener('click', () => overlay.remove());
        headerActions.append(downloadLink, closeBtn);
        header.append(titleWrap, headerActions);

        const tabsBar = document.createElement('div');
        Object.assign(tabsBar.style, {
            display: attachments.length > 1 ? 'flex' : 'none',
            gap: '8px',
            flexWrap: 'wrap',
            padding: '10px 20px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#ffffff'
        });

        const body = document.createElement('div');
        Object.assign(body.style, {
            flex: '1',
            minHeight: '0',
            backgroundColor: '#f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
        });

        if (!attachments.length) {
            body.append(element('p', 'No files were attached to this submission.', {
                color: '#64748b',
                fontSize: '14px'
            }));
        } else {
            const iframe = document.createElement('iframe');
            Object.assign(iframe.style, {
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#ffffff'
            });
            body.append(iframe);

            const selectFile = (idx) => {
                const file = attachments[idx];
                const viewUrl = `/accomplishment-report-file/${report.id}/${idx}`;
                iframe.src = viewUrl;
                iframe.title = file?.name || 'Attachment preview';
                downloadLink.href = viewUrl;
                downloadLink.download = file?.name || 'attachment';

                Array.from(tabsBar.children).forEach((tab, tabIdx) => {
                    const active = tabIdx === idx;
                    tab.style.backgroundColor = active ? '#1d4ed8' : '#ffffff';
                    tab.style.color = active ? '#ffffff' : '#334155';
                    tab.style.borderColor = active ? '#1d4ed8' : '#cbd5e1';
                });
            };

            attachments.forEach((file, idx) => {
                const tab = button(file.name || `File ${idx + 1}`, idx === 0);
                Object.assign(tab.style, {
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: '600',
                    borderRadius: '999px'
                });
                tab.addEventListener('click', () => selectFile(idx));
                tabsBar.append(tab);
            });

            selectFile(0);
        }

        dialog.append(header, tabsBar, body);
        overlay.append(dialog);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
        document.body.append(overlay);
    } catch (error) {
        alert(error.message || 'Unable to load the attached file.');
    } finally {
        if (triggerBtn) {
            triggerBtn.disabled = false;
            triggerBtn.textContent = 'View File';
        }
    }
}

function populateSubmissionTable(tableBody, records, category, message = 'No reports submitted yet.') {
    const table = tableBody.closest('table');
    const headers = table?.tHead?.rows[0];
    if (!headers) return;
    const width = Array.from(headers.cells).reduce((sum, cell) => sum + cell.colSpan, 0);
    const cellStyle = {
        padding: '12px', color: '#0f172a', background: '#fff', borderBottom: '1px solid #e2e8f0',
        verticalAlign: 'top', whiteSpace: 'normal', overflowWrap: 'anywhere', fontSize: '13px'
    };
    if (!records.length) {
        const row = element('tr');
        const cell = element('td', message, cellStyle);
        cell.colSpan = width;
        row.append(cell);
        tableBody.replaceChildren(row);
        return;
    }

    const titleColumn = ['attended', 'facilities'].includes(category) ? 2 : 1;
    const columnNames = Array.from(headers.cells).flatMap(cell =>
        Array(cell.colSpan).fill(cell.textContent.trim().toLowerCase()));

    tableBody.replaceChildren(...records.map((report, index) => {
        const row = element('tr');
        const fieldMap = parseSubmittedFields(report.form_fields);

        for (let column = 0; column < width; column++) {
            const hasNumber = category !== 'ip' && column === 0;
            const name = columnNames[column] || '';
            const normName = name.replace(/[^a-z0-9]/g, '');
            const cell = element('td', hasNumber ? String(index + 1) : '—', cellStyle);

            if (column === titleColumn) {
                const titleBlock = element('div', '', { display: 'grid', gap: '6px' });
                titleBlock.append(element('div', report.title || 'Untitled', {
                    fontWeight: '600',
                    color: '#0f172a',
                    lineHeight: '1.4'
                }));
                const metaRow = element('div', '', {
                    display: 'flex',
                    gap: '8px',
                    alignItems: 'center',
                    flexWrap: 'wrap'
                });
                metaRow.append(
                    element('span', report.reporting_period || '', { fontSize: '12px', color: '#64748b' }),
                    createStatusBadge(report.status)
                );
                titleBlock.append(metaRow);
                if (report.rejection_reason) {
                    titleBlock.append(createRejectionReasonBanner(report.rejection_reason, true));
                }
                cell.replaceChildren(titleBlock);
            } else if (normName === 'status' || normName === 'reviewstatus' || normName === 'actions') {
                cell.replaceChildren(createStatusBadge(report.status));
            } else if (normName === 'files' || normName === 'attachments' || normName === 'supportingdocs') {
                const viewFileBtn = button('View File');
                Object.assign(viewFileBtn.style, {
                    padding: '5px 12px',
                    fontSize: '12px',
                    fontWeight: '600',
                    borderRadius: '8px',
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    borderColor: '#bfdbfe',
                    whiteSpace: 'nowrap'
                });
                viewFileBtn.addEventListener('click', () => openEmbeddedFileModal(report, viewFileBtn));
                cell.replaceChildren(viewFileBtn);
            } else if (normName === 'remarks' && report.rejection_reason) {
                cell.textContent = report.rejection_reason;
                cell.style.color = '#991b1b';
            } else if (!hasNumber) {
                let value = resolveFieldValue(fieldMap, name);
                if (value && normName.includes('budget')) {
                    const num = Number(String(value).replace(/[^0-9.-]/g, ''));
                    if (Number.isFinite(num) && num > 0) {
                        value = '₱' + num.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
                    }
                }
                if (value) cell.textContent = value;
            }
            row.append(cell);
        }
        return row;
    }));
}

const AccomplishmentSummary = (submitter = false) => {
    let mainContainer
    let tableBody
    let scrollContainer
    let accomplishmentData = []
    let filteredData = []
    let activeFilters = {
        campus: 'all',
        center: 'all',
    }
    let modalElement = null
    let loadingElement = null
    let isLoading = false


    const statsCards = [
        {
            key: 'ongoingResearch',
            label: 'On Going Researches',
            icon: 'fa-flask',
            color: '#4caf50',
            gradient: 'linear-gradient(135deg, #4caf50 0%, #2e7d32 100%)'
        },
        {
            key: 'completedResearch',
            label: 'Completed Researches',
            icon: 'fa-check-circle',
            color: '#2196f3',
            gradient: 'linear-gradient(135deg, #2196f3 0%, #1565c0 100%)'
        },
        {
            key: 'conductedResearch',
            label: 'Research Trainings/Activity Conducted',
            icon: 'fa-chalkboard-teacher',
            color: '#ff9800',
            gradient: 'linear-gradient(135deg, #ff9800 0%, #e65100 100%)'
        },
        {
            key: 'trainingsAttended',
            label: 'Faculty Research Training Attended',
            icon: 'fa-user-graduate',
            color: '#00bcd4',
            gradient: 'linear-gradient(135deg, #00bcd4 0%, #00838f 100%)'
        },
        {
            key: 'igpResearch',
            label: 'IGP Research Projects',
            icon: 'fa-project-diagram',
            color: '#ff5722',
            gradient: 'linear-gradient(135deg, #ff5722 0%, #bf360c 100%)'
        },
        {
            key: 'participationResearch',
            label: 'Participation to Exhibits',
            icon: 'fa-flag',
            color: '#795548',
            gradient: 'linear-gradient(135deg, #795548 0%, #4e342e 100%)'
        },
        {
            key: 'facilitiesImprovement',
            label: 'Facilities Improvement',
            icon: 'fa-building',
            color: '#607d8b',
            gradient: 'linear-gradient(135deg, #607d8b 0%, #37474f 100%)'
        },
        {
            key: 'facultyPresentation',
            label: 'Faculty Presentations',
            icon: 'fa-video',
            color: '#9c27b0',
            gradient: 'linear-gradient(135deg, #9c27b0 0%, #6a1b9a 100%)'
        },
        {
            key: 'publicationResearch',
            label: 'Publications',
            icon: 'fa-book',
            color: '#e91e63',
            gradient: 'linear-gradient(135deg, #e91e63 0%, #880e4f 100%)'
        },
        {
            key: 'citationsResearch',
            label: 'Research Citations',
            icon: 'fa-quote-right',
            color: '#3f51b5',
            gradient: 'linear-gradient(135deg, #3f51b5 0%, #1a237e 100%)'
        },
        {
            key: 'ipAssets',
            label: 'IP Assets',
            icon: 'fa-shield-alt',
            color: '#f44336',
            gradient: 'linear-gradient(135deg, #f44336 0%, #b71c1c 100%)'
        }

    ]

    const campusOptions = [
        { value: 'all', label: 'All Campuses' },
        { value: 'Tapaz', label: 'Tapaz' },
        { value: 'Burias', label: 'Burias' },
        { value: 'Dumarao', label: 'Dumarao' },
        { value: 'Pontevedra', label: 'Pontevedra' },
        { value: 'Mambusao', label: 'Mambusao' },
        { value: 'Sigma', label: 'Sigma' },
        { value: 'Pilar', label: 'Pilar' },
        { value: 'Dayao', label: 'Dayao' },
        { value: 'Roxas City Main', label: 'Roxas City Main' }
    ]

    // Center filter options
    const centerOptions = [
        { value: 'all', label: 'All Centers' },
        { value: 'CSRDC', label: 'Crop Science Research & Development Center (CSRDC)' },
        { value: 'LRDC', label: 'Livestock Research & Development Center (LRDC)' },
        { value: 'FRDC', label: 'Fisheries Research & Development Center (FRDC)' },
        { value: 'FIRDC', label: 'Food and Industrial Technology Research & Development Center (FIRDC)' },
        { value: 'SSRDC', label: 'Social Science Research & Development Center (SSRDC)' },
        { value: 'MATEC', label: 'Machinery and Agricultural Technology Engineering Center (MATEC)' },
        { value: 'CocoRDC', label: 'Coconut Research and Development Center (Coco RDC)' },
        { value: 'Extension', label: 'Extension' }
    ]

    const showLoading = () => {
        if (!loadingElement) {
            loadingElement = Waiting()
            // Ensure loading element appears above modal
            loadingElement.style.zIndex = '9999'
            document.body.appendChild(loadingElement)
        }
    }

    const hideLoading = () => {
        if (loadingElement) {
            loadingElement.remove()
            loadingElement = null
        }
    }

    const fetchSummaryData = async () => {
        if (isLoading) return

        isLoading = true
        showLoading()

        try {
            if (submitter) {
                const { reports } = await request('list');
                const totals = Object.fromEntries(Object.entries(submitterReports).map(([key, [category]]) =>
                    [key, reports.filter(report => report.category === category).length]));
                updateStatsCards(totals);
                return;
            }
            // Build filter params for all requests
            const filterParams = new URLSearchParams()
            if (activeFilters.campus !== 'all') {
                filterParams.append('type', 'campus')
                filterParams.append('location', activeFilters.campus)
            } else if (activeFilters.center !== 'all') {
                filterParams.append('type', 'center')
                filterParams.append('location', activeFilters.center)
            }

            // 1. Fetch ongoing and completed from /monitor
            const monitorFormData = new FormData()
            monitorFormData.append('action', 'fetch')

            const monitorResponse = await fetch('/monitor', {
                method: 'POST',
                body: monitorFormData
            })
            const monitorResult = await monitorResponse.json()

            // 2. Fetch training counts (bothCounts)
            const trainingFormData = new FormData()
            trainingFormData.append('action', 'bothCounts')
            if (filterParams.toString()) {
                const params = filterParams.toString().split('&')
                params.forEach(param => {
                    const [key, value] = param.split('=')
                    trainingFormData.append(key, value)
                })
            }

            const trainingResponse = await fetch('/summaryAccomplish', {
                method: 'POST',
                body: trainingFormData
            })
            const trainingResult = await trainingResponse.json()

            // 3. Fetch IGP count (igpCount)
            const igpFormData = new FormData()
            igpFormData.append('action', 'igpCount')
            if (filterParams.toString()) {
                const params = filterParams.toString().split('&')
                params.forEach(param => {
                    const [key, value] = param.split('=')
                    igpFormData.append(key, value)
                })
            }

            const igpResponse = await fetch('/summaryAccomplish', {
                method: 'POST',
                body: igpFormData
            })
            const igpResult = await igpResponse.json()

            // 4. Fetch Participation count (participationCount)
            const participationFormData = new FormData()
            participationFormData.append('action', 'participationCount')
            if (filterParams.toString()) {
                const params = filterParams.toString().split('&')
                params.forEach(param => {
                    const [key, value] = param.split('=')
                    participationFormData.append(key, value)
                })
            }

            const participationResponse = await fetch('/summaryAccomplish', {
                method: 'POST',
                body: participationFormData
            })
            const participationResult = await participationResponse.json()

            // 5. ===== FIX: Fetch Facilities Improvement count (facilitiesCount) =====
            const facilitiesFormData = new FormData()
            facilitiesFormData.append('action', 'facilitiesCount')
            if (filterParams.toString()) {
                const params = filterParams.toString().split('&')
                params.forEach(param => {
                    const [key, value] = param.split('=')
                    facilitiesFormData.append(key, value)
                })
            }

            const facilitiesResponse = await fetch('/summaryAccomplish', {
                method: 'POST',
                body: facilitiesFormData
            })
            const facilitiesResult = await facilitiesResponse.json()

            // 6. Build stats
            const stats = {}
            statsCards.forEach(card => { stats[card.key] = 0 })

            // Stats from /monitor
            if (monitorResult.success && monitorResult.summary) {
                stats.ongoingResearch = monitorResult.summary.totalOngoing || 0
                stats.completedResearch = monitorResult.summary.completed || 0
            }

            // Stats from bothCounts
            if (trainingResult.status && trainingResult.data) {
                stats.conductedResearch = trainingResult.data.conducted || 0
                stats.trainingsAttended = trainingResult.data.attended || 0
            }

            // Stats from igpCount
            if (igpResult.status && igpResult.data) {
                stats.igpResearch = igpResult.data.igpResearch || 0
            }

            // Stats from participationCount
            if (participationResult.status && participationResult.data) {
                stats.participationResearch = participationResult.data.participation || 0
            }

            // ===== FIX: Stats from facilitiesCount =====
            if (facilitiesResult.status && facilitiesResult.data) {
                stats.facilitiesImprovement = facilitiesResult.data.facilities || 0
            }

            // Other stats (hardcoded for now - you can add endpoints for these later)
            stats.facultyPresentation = 0
            stats.publicationResearch = 0
            stats.citationsResearch = 0
            stats.ipAssets = 0

            updateStatsCards(stats)

        } catch (error) {
            console.error('Error fetching summary data:', error)
            const zeroStats = {}
            statsCards.forEach(card => { zeroStats[card.key] = 0 })
            updateStatsCards(zeroStats)
        } finally {
            isLoading = false
            hideLoading()
        }
    }

    const updateStatsCards = (stats) => {
        const statsContainer = mainContainer?.querySelector('.summary-stats-container')
        if (!statsContainer) return

        statsContainer.innerHTML = ''

        statsCards.forEach(stat => {
            const statCard = $({
                tag: 'div',
                att: {
                    className: 'summary-stat-card',
                    'data-stat-key': stat.key
                },
                style: {
                    background: 'linear-gradient(145deg, #2a2a2a 0%, #1a1a1a 100%)',
                    borderRadius: '16px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    cursor: 'pointer',
                    border: '1px solid #e2e8f0',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative',
                    overflow: 'hidden',
                    minHeight: '120px'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        e.stopPropagation()
                        openDetailModal(stat)
                    },
                    type2: 'mouseenter',
                    method2: (e) => {
                        e.currentTarget.style.transform = 'translateY(-5px)'
                        e.currentTarget.style.borderColor = stat.color
                        e.currentTarget.style.boxShadow = `0 10px 30px ${stat.color}20`
                        const overlay = e.currentTarget.querySelector('.stat-overlay')
                        if (overlay) overlay.style.opacity = '1'
                    },
                    type3: 'mouseleave',
                    method3: (e) => {
                        e.currentTarget.style.transform = 'translateY(0)'
                        e.currentTarget.style.borderColor = '#e9ecef'
                        e.currentTarget.style.boxShadow = 'none'
                        const overlay = e.currentTarget.querySelector('.stat-overlay')
                        if (overlay) overlay.style.opacity = '0'
                    }
                },
                child: [
                    // Gradient overlay
                    $({
                        tag: 'div',
                        att: { className: 'stat-overlay' },
                        style: {
                            position: 'absolute',
                            top: '0',
                            left: '0',
                            right: '0',
                            bottom: '0',
                            background: stat.gradient,
                            opacity: '0',
                            transition: 'opacity 0.3s ease',
                            borderRadius: '16px'
                        }
                    }),
                    // Icon and value row
                    $({
                        tag: 'div',
                        style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            position: 'relative',
                            zIndex: '1'
                        },
                        child: [
                            $({
                                tag: 'div',
                                style: {
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '12px',
                                    backgroundColor: `${stat.color}20`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: `1px solid ${stat.color}40`
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: `fa-solid ${stat.icon}` },
                                        style: {
                                            color: stat.color,
                                            fontSize: '20px',
                                            transition: 'transform 0.3s ease'
                                        }
                                    })
                                ]
                            }),
                            $({
                                tag: 'div',
                                style: {
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'flex-end'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'stat-value' },
                                        text: '0',
                                        style: {
                                            fontSize: '32px',
                                            fontWeight: '700',
                                            color: '#fff',
                                            lineHeight: '1.2',
                                            transition: 'color 0.3s ease'
                                        }
                                    }),
                                    $({
                                        tag: 'span',
                                        att: { className: 'stat-trend' },
                                        style: {
                                            fontSize: '11px',
                                            color: '#4caf50',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px'
                                        }
                                    })
                                ]
                            })
                        ]
                    }),
                    // Label
                    $({
                        tag: 'div',
                        style: {
                            position: 'relative',
                            zIndex: '1'
                        },
                        child: [
                            $({
                                tag: 'span',
                                text: stat.label,
                                style: {
                                    fontSize: '13px',
                                    color: '#aaa',
                                    fontWeight: '500',
                                    lineHeight: '1.4',
                                    display: '-webkit-box',
                                    WebkitLineClamp: '2',
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                    transition: 'color 0.3s ease'
                                }
                            })
                        ]
                    }),
                    // Click indicator
                    $({
                        tag: 'div',
                        style: {
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            zIndex: '1'
                        },
                        child: [
                            $({
                                tag: 'span',
                                att: { className: 'fa-solid fa-arrow-right' },
                                style: {
                                    fontSize: '12px',
                                    color: stat.color,
                                    opacity: '0',
                                    transition: 'all 0.3s ease',
                                    transform: 'translateX(-10px)'
                                }
                            })
                        ]
                    })
                ]
            })

            // Update the value from stats
            const valueEl = statCard.querySelector('.stat-value')
            if (valueEl && stats[stat.key] !== undefined) {
                valueEl.textContent = stats[stat.key]
            }

            statsContainer.appendChild(statCard)
        })
    }

    const reportComponent = (stat, officeComponent) => {
        if (!submitter) return officeComponent();
        const [category, component] = submitterReports[stat.key];
        const today = new Date();
        const period = today.getFullYear() + ' Q' + (Math.floor(today.getMonth() / 3) + 1);
        let tableBody;
        let requested = 0;
        const renderTable = async (target) => {
            if (!target) return;
            tableBody = target;
            const version = ++requested;
            try {
                const { reports } = await request('list');
                if (version !== requested) return;
                const records = reports.filter(report => report.category === category);
                populateSubmissionTable(target, records, category);
                const count = report.querySelector('.record-count');
                if (count) count.textContent = records.length + (records.length === 1 ? ' record' : ' records');
            } catch (error) {
                if (version === requested) populateSubmissionTable(target, [], category, error.message);
            }
        };
        const submitReport = reportSubmitter(category, stat.label, () => period, () => {
            fetchSummaryData();
            renderTable(tableBody);
        });
        submitReport.renderTable = renderTable;
        const report = component(submitReport);
        renderTable(report.querySelector('table tbody'));
        return report;
    };

    const openDetailModal = (stat) => {
        if (modalElement) {
            modalElement.remove()
        }
        // Check if this is the "On Going Researches" card
        if (stat.key === 'ongoingResearch') {
            // Create modal container
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '10000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '10001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // On Going Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    // Append the onGoingResearch component
                                    const ongoingComponent = reportComponent(stat, onGoingResearch)
                                    if (ongoingComponent) {
                                        el.appendChild(ongoingComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('.summary-modal-box, div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'completedResearch') {
            //completedResearch component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const completedComponent = reportComponent(stat, completedResearch)
                                    if (completedComponent) {
                                        el.appendChild(completedComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'conductedResearch') {
            //conductedResearch component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const conductedComponent = reportComponent(stat, conductedResearch)
                                    if (conductedComponent) {
                                        el.appendChild(conductedComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'trainingsAttended') {
            //trainingsAttended component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const trainingAttendedComponent = reportComponent(stat, trainingsAttended)
                                    if (trainingAttendedComponent) {
                                        el.appendChild(trainingAttendedComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'igpResearch') {
            //igpResearch component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const igpResearchComponent = reportComponent(stat, igpResearch)
                                    if (igpResearchComponent) {
                                        el.appendChild(igpResearchComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'participationResearch') {
            //participation research component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const participationResComponent = reportComponent(stat, participationResearch)
                                    if (participationResComponent) {
                                        el.appendChild(participationResComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'facilitiesImprovement') {
            //facilities improvement component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const facilitiesImprovementComponent = reportComponent(stat, facilitiesImprovement)
                                    if (facilitiesImprovementComponent) {
                                        el.appendChild(facilitiesImprovementComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'facultyPresentation') {
            //faculty presentation component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const facultyPresentationComponent = reportComponent(stat, facultyPresentation)
                                    if (facultyPresentationComponent) {
                                        el.appendChild(facultyPresentationComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'publicationResearch') {
            //faculty presentation component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const publicationResearchComponent = reportComponent(stat, publicationResearch)
                                    if (publicationResearchComponent) {
                                        el.appendChild(publicationResearchComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'citationsResearch') {
            //faculty presentation component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const citationsResearchComponent = reportComponent(stat, citationsResearch)
                                    if (citationsResearchComponent) {
                                        el.appendChild(citationsResearchComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        if (stat.key === 'ipAssets') {
            //faculty presentation component
            modalElement = $({
                tag: 'div',
                att: { className: 'summary-detail-modal-overlay' },
                style: {
                    position: 'fixed',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: submitter ? '990' : '1000',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                },
                event: {
                    type: 'click',
                    method: (e) => {
                        if (e.target.className === 'summary-detail-modal-overlay') {
                            closeModal()
                        }
                    }
                },
                child: [
                    $({
                        tag: 'div',
                        style: {
                            backgroundColor: '#1e1e1e',
                            width: '95%',
                            maxWidth: '95%',
                            height: '90vh',
                            maxHeight: '90vh',
                            borderRadius: '20px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transform: 'scale(0.9) translateY(20px)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        },
                        child: [
                            // Close button
                            $({
                                tag: 'div',
                                style: {
                                    position: 'absolute',
                                    top: '16px',
                                    right: '16px',
                                    zIndex: '1001'
                                },
                                child: [
                                    $({
                                        tag: 'span',
                                        att: { className: 'fa-solid fa-times' },
                                        style: {
                                            color: '#888',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            padding: '8px',
                                            borderRadius: '8px',
                                            backgroundColor: 'rgba(0,0,0,0.5)',
                                            transition: 'all 0.2s ease'
                                        },
                                        event: {
                                            type: 'click',
                                            method: closeModal,
                                            type2: 'mouseenter',
                                            method2: (e) => {
                                                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'
                                                e.target.style.color = '#fff'
                                            },
                                            type3: 'mouseleave',
                                            method3: (e) => {
                                                e.target.style.backgroundColor = 'rgba(0,0,0,0.5)'
                                                e.target.style.color = '#888'
                                            }
                                        }
                                    })
                                ]
                            }),
                            // Completed Research content
                            $({
                                tag: 'div',
                                style: {
                                    width: '100%',
                                    height: '100%',
                                    overflow: 'auto'
                                },
                                elementHandler: (el) => {
                                    const ipAssetsComponent = reportComponent(stat, PatentUM)
                                    if (ipAssetsComponent) {
                                        el.appendChild(ipAssetsComponent)
                                    }
                                }
                            })
                        ]
                    })
                ]
            })

            document.body.appendChild(modalElement)

            // Trigger animation
            setTimeout(() => {
                if (modalElement) {
                    modalElement.style.opacity = '1'
                    const modalBox = modalElement.querySelector('div[style*="border-radius: 20px"]')
                    if (modalBox && modalBox.style) {
                        modalBox.style.transform = 'scale(1) translateY(0)'
                    }
                }
            }, 10)

            return
        }
        // Placeholder for modal content - you can implement the actual modal later
        const modalContent = getModalContent(stat)

        modalElement = $({
            tag: 'div',
            att: { className: 'summary-detail-modal-overlay' },
            style: {
                position: 'fixed',
                top: '0',
                left: '0',
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                backdropFilter: 'blur(8px)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: submitter ? '990' : '1000',
                opacity: '0',
                transition: 'opacity 0.3s ease'
            },
            event: {
                type: 'click',
                method: (e) => {
                    if (e.target.className === 'summary-detail-modal-overlay') {
                        closeModal()
                    }
                }
            },
            child: [modalContent]
        })

        document.body.appendChild(modalElement)

        // Trigger animation
        setTimeout(() => {
            if (modalElement) {
                modalElement.style.opacity = '1'
                const modalBox = modalElement.querySelector('.summary-modal-box')
                if (modalBox) {
                    modalBox.style.transform = 'scale(1) translateY(0)'
                }
            }
        }, 10)
    }

    const getModalContent = (stat) => {
        return $({
            tag: 'div',
            att: { className: 'summary-modal-box' },
            style: {
                backgroundColor: '#ffffff',
                width: '90%',
                maxWidth: '800px',
                maxHeight: '85vh',
                borderRadius: '16px',
                border: '1px solid #e9ecef',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                transform: 'scale(0.9) translateY(20px)',
                transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
            },
            child: [
                // Modal header
                $({
                    tag: 'div',
                    style: {
                        padding: '24px 28px',
                        borderBottom: `2px solid ${stat.color}25`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: `linear-gradient(135deg, ${stat.color}06 0%, transparent 100%)`,
                        borderRadius: '16px 16px 0 0'
                    },
                    child: [
                        $({
                            tag: 'div',
                            style: {
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px'
                            },
                            child: [
                                $({
                                    tag: 'div',
                                    style: {
                                        width: '44px',
                                        height: '44px',
                                        borderRadius: '12px',
                                        backgroundColor: `${stat.color}15`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: `1px solid ${stat.color}20`
                                    },
                                    child: [
                                        $({
                                            tag: 'span',
                                            att: { className: `fa-solid ${stat.icon}` },
                                            style: { color: stat.color, fontSize: '20px' }
                                        })
                                    ]
                                }),
                                $({
                                    tag: 'h3',
                                    text: stat.label,
                                    style: {
                                        color: '#212529',
                                        fontSize: '20px',
                                        fontWeight: '600',
                                        margin: '0'
                                    }
                                })
                            ]
                        }),
                        $({
                            tag: 'span',
                            att: { className: 'fa-solid fa-times' },
                            style: {
                                color: '#6c757d',
                                cursor: 'pointer',
                                fontSize: '20px',
                                padding: '8px',
                                borderRadius: '8px',
                                transition: 'all 0.2s ease'
                            },
                            event: {
                                type: 'click',
                                method: closeModal
                            },
                            event2: {
                                type: 'mouseenter',
                                method: (e) => {
                                    e.target.style.backgroundColor = '#f8f9fa'
                                    e.target.style.color = '#212529'
                                }
                            },
                            event3: {
                                type: 'mouseleave',
                                method: (e) => {
                                    e.target.style.backgroundColor = 'transparent'
                                    e.target.style.color = '#6c757d'
                                }
                            }
                        })
                    ]
                }),
                // Modal body
                $({
                    tag: 'div',
                    style: {
                        padding: '28px',
                        overflow: 'auto',
                        flex: '1',
                        backgroundColor: '#fafbfc'
                    },
                    child: [
                        // Content
                        $({
                            tag: 'div',
                            style: {
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '40px 20px',
                                textAlign: 'center'
                            },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: `fa-solid ${stat.icon}` },
                                    style: {
                                        fontSize: '56px',
                                        color: stat.color,
                                        marginBottom: '20px',
                                        opacity: '0.3'
                                    }
                                }),
                                $({
                                    tag: 'p',
                                    text: `Detailed view for "${stat.label}" will be implemented here.`,
                                    style: {
                                        color: '#495057',
                                        fontSize: '16px',
                                        lineHeight: '1.6',
                                        marginBottom: '10px',
                                        maxWidth: '500px'
                                    }
                                }),
                                $({
                                    tag: 'div',
                                    style: {
                                        display: 'flex',
                                        gap: '8px',
                                        flexWrap: 'wrap',
                                        justifyContent: 'center',
                                        marginTop: '20px'
                                    },
                                    child: [
                                        createFilterBadge('Campus:', activeFilters.campus === 'all' ? 'All' : activeFilters.campus, stat.color),
                                        createFilterBadge('Center:', activeFilters.center === 'all' ? 'All' : activeFilters.center, stat.color),
                                    ]
                                })
                            ]
                        })
                    ]
                }),
                // Modal footer
                $({
                    tag: 'div',
                    style: {
                        padding: '16px 28px',
                        borderTop: '1px solid #e9ecef',
                        display: 'flex',
                        justifyContent: 'flex-end',
                        backgroundColor: '#ffffff',
                        borderRadius: '0 0 16px 16px'
                    },
                    child: [
                        $({
                            tag: 'button',
                            text: 'Close',
                            style: {
                                padding: '10px 24px',
                                backgroundColor: 'transparent',
                                border: '1px solid #dee2e6',
                                borderRadius: '8px',
                                color: '#495057',
                                fontSize: '14px',
                                fontWeight: '500',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            },
                            event: {
                                type: 'click',
                                method: closeModal
                            },
                            event2: {
                                type: 'mouseenter',
                                method: (e) => {
                                    e.target.style.backgroundColor = '#f8f9fa'
                                    e.target.style.borderColor = '#0d6efd'
                                    e.target.style.color = '#212529'
                                }
                            },
                            event3: {
                                type: 'mouseleave',
                                method: (e) => {
                                    e.target.style.backgroundColor = 'transparent'
                                    e.target.style.borderColor = '#dee2e6'
                                    e.target.style.color = '#495057'
                                }
                            }
                        })
                    ]
                })
            ]
        })
    }

    const createFilterBadge = (label, value, color) => {
        return $({
            tag: 'span',
            style: {
                padding: '6px 12px',
                backgroundColor: `${color}15`,
                border: `1px solid ${color}30`,
                borderRadius: '20px',
                fontSize: '12px',
                color: '#ccc',
                display: 'inline-flex',
                gap: '6px'
            },
            child: [
                $({
                    tag: 'span',
                    text: label,
                    style: { color: '#888' }
                }),
                $({
                    tag: 'span',
                    text: value,
                    style: { color: color, fontWeight: '500' }
                })
            ]
        })
    }

    const closeModal = () => {
        if (modalElement) {
            modalElement.style.opacity = '0'
            const modalBox = modalElement.querySelector('.summary-modal-box')
            if (modalBox) {
                modalBox.style.transform = 'scale(0.9) translateY(20px)'
            }

            setTimeout(() => {
                if (modalElement && modalElement.remove) {
                    modalElement.remove()
                    modalElement = null
                }
            }, 300)
        }
    }


    const applyFilters = () => {
        updateFilterBadges()
        fetchSummaryData()
    }

    const updateFilterBadges = () => {
        const badgesContainer = document.querySelector('.active-filters-container')
        if (!badgesContainer) return

        badgesContainer.innerHTML = ''

        if (activeFilters.campus !== 'all') {
            badgesContainer.appendChild(createFilterBadge('Campus:', activeFilters.campus, '#2196f3'))
        }
        if (activeFilters.center !== 'all') {
            const centerLabel = centerOptions.find(c => c.value === activeFilters.center)?.label || activeFilters.center
            badgesContainer.appendChild(createFilterBadge('Center:', centerLabel.substring(0, 30) + '...', '#ff9800'))
        }
    }

    const filterByCampus = (campus) => {
        activeFilters.campus = campus
        applyFilters()
    }

    const filterByCenter = (center) => {
        activeFilters.center = center
        applyFilters()
    }

    const updateTableWithData = () => {
        if (!tableBody) return
    }

    const showEmptyState = () => {
    }

    const getMainContainer = (el) => {
        mainContainer = el
    }

    const FilterSection = () => {
        return $({
            tag: 'div',
            att: { className: 'summary-filter-section' },
            style: {
                padding: '16px 24px',
                backgroundColor: '#ffffff',
                borderBottom: '1px solid #e9ecef',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
            },
            child: [
                $({
                    tag: 'div',
                    style: {
                        display: 'flex',
                        gap: '12px',
                        flexWrap: 'wrap',
                        alignItems: 'center'
                    },
                    child: [
                        createFilterSelect('Campus', campusOptions, activeFilters.campus, filterByCampus),
                        createFilterSelect('Center', centerOptions, activeFilters.center, filterByCenter),
                    ]
                }),
                $({
                    tag: 'div',
                    att: { className: 'active-filters-container' },
                    style: {
                        display: 'flex',
                        gap: '8px',
                        flexWrap: 'wrap',
                        minHeight: '28px'
                    }
                })
            ]
        })
    }

    const createFilterSelect = (label, options, currentValue, onChange) => {
        const selectId = `filter-${label.toLowerCase().replace(/\s+/g, '-')}`

        return $({
            tag: 'div',
            style: {
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
            },
            child: [
                $({
                    tag: 'label',
                    att: { for: selectId },
                    text: `${label}:`,
                    style: {
                        color: '#495057',
                        fontSize: '13px',
                        fontWeight: '500',
                        whiteSpace: 'nowrap'
                    }
                }),
                $({
                    tag: 'select',
                    att: { id: selectId },
                    style: {
                        backgroundColor: '#ffffff',
                        border: '1px solid #dee2e6',
                        borderRadius: '8px',
                        padding: '8px 32px 8px 12px',
                        color: '#212529',
                        fontSize: '13px',
                        outline: 'none',
                        cursor: 'pointer',
                        appearance: 'none',
                        backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23495057\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")',
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 8px center',
                        backgroundSize: '14px',
                        minWidth: '180px',
                        transition: 'all 0.2s ease'
                    },
                    child: options.map(opt =>
                        $({
                            tag: 'option',
                            att: {
                                value: opt.value,
                                selected: opt.value === currentValue
                            },
                            text: opt.label,
                            style: {
                                backgroundColor: '#ffffff',
                                color: '#212529',
                                padding: '8px'
                            }
                        })
                    ),
                    event: {
                        type: 'change',
                        method: (e) => onChange(e.target.value)
                    },
                    event2: {
                        type: 'focus',
                        method: (e) => {
                            e.target.style.borderColor = '#0d6efd'
                            e.target.style.boxShadow = '0 0 0 3px rgba(13, 110, 253, 0.1)'
                            e.target.style.backgroundColor = '#ffffff'
                        }
                    },
                    event3: {
                        type: 'blur',
                        method: (e) => {
                            e.target.style.borderColor = '#dee2e6'
                            e.target.style.boxShadow = 'none'
                            e.target.style.backgroundColor = '#ffffff'
                        }
                    }
                })
            ]
        })
    }

    const HeaderSection = () => {
        return $({
            tag: 'div',
            att: { className: 'summary-header-section' },
            style: {
                padding: '20px 24px',
                backgroundColor: '#ffffff',
                borderBottom: '1px solid #e9ecef',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px'
            },
            child: [
                $({
                    tag: 'div',
                    style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                    },
                    child: [
                        $({
                            tag: 'div',
                            style: {
                                width: '40px',
                                height: '40px',
                                borderRadius: '10px',
                                background: 'linear-gradient(135deg, #0d6efd 0%, #0a58ca 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: 'fa-solid fa-chart-pie' },
                                    style: { color: '#fff', fontSize: '18px' }
                                })
                            ]
                        }),
                        $({
                            tag: 'div',
                            child: [
                                $({
                                    tag: 'h2',
                                    text: 'Summary of Accomplishment',
                                    style: {
                                        color: '#212529',
                                        fontSize: '22px',
                                        fontWeight: '600',
                                        margin: '0',
                                        lineHeight: '1.3'
                                    }
                                }),
                                $({
                                    tag: 'p',
                                    text: 'Research, Development and Extension Accomplishment Overview',
                                    style: {
                                        color: '#6c757d',
                                        fontSize: '13px',
                                        margin: '2px 0 0 0'
                                    }
                                })
                            ]
                        })
                    ]
                }),
                $({
                    tag: 'div',
                    style: {
                        display: 'flex',
                        gap: '10px'
                    },
                    child: [
                        submitter ? null : $({
                            tag: 'button',
                            att: { className: 'summary-review-btn' },
                            style: {
                                padding: '8px 16px',
                                backgroundColor: '#eff6ff',
                                border: '1px solid #bfdbfe',
                                borderRadius: '8px',
                                color: '#1d4ed8',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                transition: 'all 0.2s ease'
                            },
                            child: [
                                $({ tag: 'span', att: { className: 'fa-solid fa-inbox' }, style: { fontSize: '13px' } }),
                                $({ tag: 'span', text: 'Review Submissions' }),
                                $({
                                    tag: 'span',
                                    att: { className: 'summary-pending-badge' },
                                    text: '0',
                                    style: {
                                        display: 'none',
                                        padding: '1px 7px',
                                        borderRadius: '999px',
                                        backgroundColor: '#dc2626',
                                        color: '#ffffff',
                                        fontSize: '11px',
                                        fontWeight: '700'
                                    },
                                    elementHandler: async (badge) => {
                                        try {
                                            const res = await request('list');
                                            const pending = (res.reports || []).filter(r => r.status === 'pending').length;
                                            if (pending > 0) {
                                                badge.textContent = String(pending);
                                                badge.style.display = 'inline-block';
                                            }
                                        } catch {
                                            // Ignore badge load error
                                        }
                                    }
                                })
                            ],
                            event: {
                                type: 'click',
                                method: () => {
                                    const overlay = document.createElement('div');
                                    Object.assign(overlay.style, {
                                        position: 'fixed', inset: '0', zIndex: '10050',
                                        backgroundColor: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(3px)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
                                    });
                                    const dialog = document.createElement('div');
                                    Object.assign(dialog.style, {
                                        width: 'min(1040px, 96vw)', height: 'min(860px, 92vh)',
                                        backgroundColor: '#f8fafc', borderRadius: '18px',
                                        overflow: 'hidden', display: 'flex', flexDirection: 'column',
                                        boxShadow: '0 25px 60px rgba(15, 23, 42, 0.28)'
                                    });
                                    const topBar = document.createElement('div');
                                    Object.assign(topBar.style, {
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                        padding: '12px 20px', backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0'
                                    });
                                    const label = element('span', 'RDE Office · Accomplishment Submissions', {
                                        fontWeight: '700', fontSize: '14px', color: '#1e293b'
                                    });
                                    const closeBtn = button('Close');
                                    closeBtn.addEventListener('click', () => overlay.remove());
                                    topBar.append(label, closeBtn);
                                    const bodyWrap = document.createElement('div');
                                    Object.assign(bodyWrap.style, { flex: '1', minHeight: '0', overflow: 'hidden' });
                                    bodyWrap.append(ReportHistory(() => {
                                        fetchSummaryData();
                                        const badge = mainContainer?.querySelector('.summary-pending-badge');
                                        if (badge) {
                                            request('list').then(res => {
                                                const pending = (res.reports || []).filter(r => r.status === 'pending').length;
                                                badge.textContent = String(pending);
                                                badge.style.display = pending > 0 ? 'inline-block' : 'none';
                                            }).catch(() => {});
                                        }
                                    }));
                                    dialog.append(topBar, bodyWrap);
                                    overlay.append(dialog);
                                    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
                                    document.body.append(overlay);
                                }
                            }
                        }),
                        submitter ? null : $({
                            tag: 'button',
                            att: { className: 'summary-export-btn' },
                            style: {
                                padding: '8px 16px',
                                backgroundColor: 'transparent',
                                border: '1px solid #dee2e6',
                                borderRadius: '8px',
                                color: '#495057',
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                transition: 'all 0.2s ease'
                            },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: 'fa-solid fa-download' },
                                    style: { fontSize: '12px' }
                                }),
                                $({ tag: 'span', text: 'Export Report' })
                            ],
                            event: {
                                type: 'click',
                                method: () => {
                                }
                            }
                        }),
                        $({
                            tag: 'button',
                            att: { className: 'summary-refresh-btn' },
                            style: {
                                padding: '8px 16px',
                                backgroundColor: '#0d6efd',
                                border: 'none',
                                borderRadius: '8px',
                                color: '#ffffff',
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                transition: 'all 0.2s ease',
                                boxShadow: '0 2px 8px rgba(13, 110, 253, 0.3)'
                            },
                            child: [
                                $({
                                    tag: 'span',
                                    att: { className: 'fa-solid fa-rotate' },
                                    style: { fontSize: '12px' }
                                }),
                                $({ tag: 'span', text: 'Refresh Data' })
                            ],
                            event: {
                                type: 'click',
                                method: () => {
                                    fetchSummaryData()
                                }
                            }
                        })
                    ]
                })
            ]
        })
    }

    const StatsGrid = () => {
        return $({
            tag: 'div',
            style: {
                padding: '24px',
                overflow: 'auto',
                flex: '1'
            },
            child: [
                $({
                    tag: 'div',
                    att: { className: 'summary-stats-container' },
                    style: {
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: '20px'
                    }
                })
            ]
        })
    }

    const initialize = () => {
        fetchSummaryData()
    }

    const summaryContainer = $({
        tag: 'div',
        att: { className: 'summary-accomplishment-container' },
        style: {
            width: '100%',
            height: '100%',
            backgroundColor: '#ffffff',
            border: '1px solid #e9ecef',
            borderRadius: '12px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            fontFamily: "'Inter', 'Segoe UI', sans-serif"
        },
        externalStyle: '/client/component/rdeStaffComponent/accomplishments/summaryAccomplishment.css',
        elementHandler: getMainContainer,
        child: [
            HeaderSection(),
            submitter ? null : FilterSection(),
            StatsGrid()
        ]
    })

    setTimeout(initialize, 100)

    return summaryContainer
}

export const SummaryAccomplishment = () => {
    return AccomplishmentSummary();
};

export const AccomplishmentSubmissionPage = () => AccomplishmentSummary(true);

export const getSummaryStats = (data) => {
    return {
        ongoingResearch: data.filter(item => item.status === 'ongoing').length,
        completedResearch: data.filter(item => item.status === 'completed').length,
        conductedResearch: data.filter(item => item.type === 'training').length,
        facultyPresentation: data.filter(item => item.type === 'presentation').length,
        trainingsAttended: data.filter(item => item.type === 'faculty_training').length,
        igpResearch: data.filter(item => item.type === 'igp').length,
        participationResearch: data.filter(item => item.type === 'exhibit').length,
        facilitiesImprovement: data.filter(item => item.type === 'facility').length,
        publicationResearch: data.filter(item => item.type === 'publication').length,
        citationsResearch: data.filter(item => item.type === 'citation').length,
        ipAssets: data.filter(item => item.type === 'ipassets').length
    }
}

export const formatSummaryDate = (date) => {
    if (!date) return '—'
    const d = new Date(date)
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}
