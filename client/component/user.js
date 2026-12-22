import { AccomplishmentSubmissionPage } from './rdeStaffComponent/accomplishments/summaryAccomplishment.js';
import { $, UnderConstruction } from '../lib/lib.js';
import { NavBar } from "./centerDirectorComponent/layout/navigation.js";
import { Frame } from "./centerDirectorComponent/layout/userFrame.js";
import { Button } from "./centerDirectorComponent/layout/navigation.js";
import { Research } from "./centerDirectorComponent/research/research.js";
import { Error } from "../error.js";
import { Header } from "./otherComponent/header.js";
import { Settings } from "./centerDirectorComponent/settings/settings.js";
import { Create } from "./centerDirectorComponent/proposals/create.js";
import { Files } from "./centerDirectorComponent/documents/Files.js";
import { ReqButton } from "./centerDirectorComponent/requests/Request.js";
import { Publication } from "./centerDirectorComponent/research/outputs/publicationUser.js";
import { PatentUM } from "./centerDirectorComponent/research/outputs/patentUMuser.js";
import { Utilization } from './centerDirectorComponent/utilization/utilizationUser.js';
import { QuarterlyMonitoringComponent } from './rdeStaffComponent/quarterlyMonitoring/quarterlyMonitoring.js';

const SidebarIdentity = () => {
    const name = $({ tag: 'strong', text: 'Loading profile…' });
    const designation = $({ tag: 'span' });
    const campus = $({ tag: 'span' });

    return $({
        tag: 'div',
        att: { className: 'sidebar-identity' },
        child: [name, designation, campus],
        elementHandler: async (element) => {
            element.setAttribute('aria-live', 'polite');
            try {
                const form = new FormData();
                form.append('settingsInfo', 'true');
                const response = await fetch('/settings', { method: 'POST', body: form });
                const { status, data } = await response.json();
                if (!response.ok || !status || !data) {
                    throw new Error('Profile unavailable');
                }

                name.textContent = data.fullName?.trim() || data.username?.trim() || 'Signed-in user';
                designation.textContent = data.userType?.trim() || '';
                const assignedCampus = data.assignedCampus?.trim() || data.campus?.trim();
                campus.textContent = assignedCampus ? `Campus · ${assignedCampus}` : 'No campus assigned';
            } catch {
                name.textContent = 'Profile unavailable';
            }
        }
    });
};

// Map of tab IDs to their components and configurations
const tabs = {
    'research-tab': {
        url: '/user/research/submittedDocs/submittedFiles',
        urlPattern: '/user/research/',
        label: 'Event/Activity Documents',
        icon: 'fa fa-calendar',
        page: Research,
        disabled: false,
        index: 0
    },

    'proposal-tab': {
        url: '/user/create/share',
        urlPattern: '/user/create/',
        label: 'Activity Proposal',
        icon: 'fa fa-file-text',
        page: Create,
        disabled: false,
        index: 1
    },

    'communication-tab': {
        url: '/user/systemFiles',
        urlPattern: '/user/systemFiles',
        label: 'Communication',
        icon: 'fa fa-paper-plane-o',
        page: Files,
        disabled: false,
        index: 2
    },
    /*'publication-tab': {
        url: '/user/publication',
        urlPattern: '/user/publication',
        label: 'Publication',
        icon: 'fa fa-book',
        page: Publication,
        disabled: false,
        index: 3
    },
    'patent-tab': {
        url: '/user/patent',
        urlPattern: '/user/patent',
        label: 'Patent',
        icon: 'fa fa-trademark',
        page: PatentUM,
        disabled: false,
        index: 4
    },
    'utilization-tab': {
        url: '/user/utilization',
        urlPattern: '/user/utilization',
        label: 'Utilization',
        icon: 'fa fa-handshake-o',
        page: Utilization,
        disabled: false,
        index: 5
    },*/
    'accomplishment-tab': {
        url: '/user/accomplishmentReport',
        urlPattern: '/user/accomplishmentReport',
        label: 'Accomplishment Reports',
        icon: 'fa fa-chart-bar',
        page: AccomplishmentSubmissionPage,
        disabled: false,
        index: 3
    },
    'quarterly-monitoring-tab': {
        url: '/user/quarterlyMonitoring',
        urlPattern: '/user/quarterlyMonitoring',
        label: 'Quarterly Monitoring',
        icon: 'fa fa-line-chart',
        page: () => QuarterlyMonitoringComponent({ submissionMode: true }),
        disabled: false,
        index: 4
    },
    'settings-tab': {
        url: '/user/settings/userInfo',
        urlPattern: '/user/settings/',
        label: 'Settings',
        icon: 'fa fa-sliders',
        page: Settings,
        disabled: false,
        index: 6
    }
}

// Order of tabs for display (using IDs)
const tabOrder = ['research-tab', 'proposal-tab', 'communication-tab',/* 'publication-tab', 'patent-tab', 'utilization-tab',*/ 'accomplishment-tab', 'quarterly-monitoring-tab', 'settings-tab'];

//Logo of CAPSU
export const UserPanel = () => {

    const currentPath = window.location.pathname;

    let needsRedirect = false;
    let redirectUrl = '/user/research/submittedDocs/submittedFiles'; // Default to research tab

    Object.entries(tabs).forEach(([tabId, tab]) => {
        if (currentPath.startsWith(tab.urlPattern) && tab.disabled) {
            console.warn(`⚠ Visiting disabled tab URL: ${tabId} (${tab.label}). Redirecting to research tab.`);
            needsRedirect = true;
        }
    });

    if (currentPath === '/user' || currentPath === '/user/') {
        needsRedirect = true;
    }

    if (needsRedirect) {
        window.location.replace(redirectUrl);
        return null;
    }

    let activeTabId = 'research-tab';

    Object.entries(tabs).forEach(([tabId, tab]) => {
        if (!tab.disabled && currentPath.startsWith(tab.urlPattern)) {
            activeTabId = tabId;
        }
    });

    if (tabs[activeTabId]?.disabled) {
        activeTabId = 'research-tab';
    }

    const Props = {
        getNav: (nav) => {
            nav.appendChild($({
                tag: 'div',
                att: {
                    className: 'modern-logo'
                },
                child: [
                    $({
                        tag: 'div',
                        att: {
                            className: 'logo-container'
                        },
                        child: [
                            $({
                                tag: 'img',
                                att: {
                                    src: '/client/images/cap.png',
                                    alt: 'CAPSU Logo',
                                    className: 'capsu-logo'
                                },
                                style: {
                                    width: '150px',
                                    height: '150px',
                                    objectFit: 'contain'
                                }
                            })
                        ]
                    })
                ]
            }))

            nav.append(SidebarIdentity(), ReqButton());

            // Render tabs in the specified order
            tabOrder.forEach((tabId) => {
                const tab = tabs[tabId];
                if (!tab) return;

                // Create the button
                const button = Button({
                    icon: {
                        type: 'icon',
                        text: tab.icon,
                        class: 'tabsIcon'
                    },
                    label: {
                        type: 'label',
                        text: tab.label,
                        class: 'tabsButton'
                    },
                    eventHandler: () => {
                        if (tab.disabled) {
                            document.body.appendChild(UnderConstruction({
                                message: `${tab.label} feature is currently under construction`,
                            }));
                        } else {
                            window.location.assign(tab.url);
                        }
                    }
                });

                // Remove any existing classes
                button.className = button.className
                    .replace(/active-nav/g, '')
                    .replace(/userAnimate/g, '')
                    .replace(/disabled-tab/g, '')
                    .trim();

                // disabled class if tab is disabled
                if (tab.disabled) {
                    button.classList.add('disabled-tab');
                }

                // active class ONLY if this is the active tab AND it's not disabled
                if (tabId === activeTabId && !tab.disabled) {
                    button.classList.add('active-nav');
                }

                const buttonWrapper = $({
                    tag: 'div',
                    att: {
                        className: 'nav-item-wrapper',
                        'data-tab-id': tabId
                    },
                    child: [button]
                });

                nav.appendChild(buttonWrapper);
            });
            
            const activeButtons = nav.querySelectorAll('.active-nav');
            if (activeButtons.length > 1) {
                for (let i = 1; i < activeButtons.length; i++) {
                    activeButtons[i].classList.remove('active-nav');
                }
            }
        },
        getFrame: (frame) => {
            frame.className = 'modern-frame';

            let activeTab = tabs[activeTabId];

            if (activeTab?.disabled) {
                activeTabId = 'research-tab';
                activeTab = tabs['research-tab'];
            }

            if (activeTab && !activeTab.disabled) {
                const pageWrapper = $({
                    tag: 'div',
                    att: {
                        className: 'page-wrapper'
                    },
                    child: [activeTab.page()]
                });
                frame.appendChild(pageWrapper);
            } else {
                // Ultimate fallback
                frame.appendChild(Error());
            }
        }
    }

    // Only Header if root element exists
    const root = document.getElementById('root');
    if (root) {
        root.appendChild(Header());
    }

    return ($({
        tag: 'div',
        externalStyle: '/client/component/centerDirectorComponent/layout/user.css',
        child: [
            $({
                tag: 'div',
                att: {
                    className: 'modern-user-panel'
                },
                child: [
                    NavBar(Props),
                    Frame(Props)
                ]
            })
        ]
    }))
}
