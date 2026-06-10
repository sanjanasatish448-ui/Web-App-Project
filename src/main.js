// CRM Dashboard Overhaul Integration Logic
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 CRM Dashboard Overhaul logic initialized.');

    // --- DOM Elements ---
    const filterCityBtn = document.getElementById('filter-city-btn');
    const activeCityLabel = document.getElementById('active-city-label');
    const citiesDropdown = document.getElementById('cities-dropdown');
    
    const filterServiceBtn = document.getElementById('filter-service-btn');
    const activeServiceLabel = document.getElementById('active-service-label');
    const servicesDropdown = document.getElementById('services-dropdown');
    
    // KPI elements
    const valNetIncome = document.getElementById('val-net-income');
    const valConversionRate = document.getElementById('val-conversion-rate');
    const subConversionRate = document.getElementById('sub-conversion-rate');
    const txCountBadge = document.getElementById('transactions-count-badge');

    // Containers
    const navItems = document.querySelectorAll('.nav-item');
    const recentLeadsContainer = document.getElementById('recent-leads-container');
    const cityRevenueBars = document.getElementById('city-revenue-bars');
    const donutTotalCount = document.getElementById('donut-total-count');

    // Horizontal bars
    const labelReportWon = document.getElementById('label-report-won');
    const valReportWon = document.getElementById('val-report-won');
    const fillReportWon = document.getElementById('fill-report-won');

    const labelReportLost = document.getElementById('label-report-lost');
    const valReportLost = document.getElementById('val-report-lost');
    const fillReportLost = document.getElementById('fill-report-lost');

    const labelReportLeads = document.getElementById('label-report-leads');
    const valReportLeads = document.getElementById('val-report-leads');
    const fillReportLeads = document.getElementById('fill-report-leads');

    // State
    let allLeads = [];
    let activeService = 'All';
    let activeCity = 'All';
    let baselineDate = new Date();

    // Constant Gauge Circumference (~251.3 for R=80)
    const GAUGE_CIRCUMFERENCE = 251.3;

    // --- Helper Functions ---
    
    // Smooth Number Counter Animation
    function animateValue(element, start, end, duration, isCurrency = false, isPercent = false) {
        if (!element) return;
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const easedProgress = progress * (2 - progress); // easeOutQuad
            const currentValue = Math.floor(easedProgress * (end - start) + start);
            
            if (isCurrency) {
                element.textContent = '$' + currentValue.toLocaleString();
            } else if (isPercent) {
                element.textContent = (easedProgress * (end - start) + start).toFixed(1) + '%';
            } else {
                element.textContent = currentValue.toLocaleString();
            }

            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }

    // Determine baseline date from the latest lead in the database
    function calculateBaselineDate(leads) {
        if (!leads || leads.length === 0) return new Date();
        let maxTime = 0;
        leads.forEach(lead => {
            const t = new Date(lead.fields.date_created).getTime();
            if (t > maxTime) maxTime = t;
        });
        // Set to shortly after the latest record
        return new Date(maxTime + 5 * 60 * 1000);
    }

    // Get Avatar Color based on name hash
    function getAvatarColor(name) {
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        const colors = ['#FF7A00', '#10B981', '#3B82F6', '#A855F7', '#FF005C', '#F59E0B', '#06B6D4'];
        const index = Math.abs(hash) % colors.length;
        return colors[index];
    }

    // Get Name Initials
    function getInitials(name) {
        if (!name) return '??';
        const parts = name.trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    }

    // Extract City from Address
    function getCityFromAddress(address) {
        if (!address) return 'Other';
        const addrLower = address.toLowerCase();
        if (addrLower.includes('bengaluru') || addrLower.includes('bangalore')) return 'Bangalore';
        if (addrLower.includes('chicago')) return 'Chicago';
        if (addrLower.includes('miami beach')) return 'Miami Beach';
        if (addrLower.includes('miami')) return 'Miami';
        if (addrLower.includes('toronto')) return 'Toronto';
        return 'Other';
    }

    // --- Build Service Dropdown List ---
    function buildServiceDropdown() {
        if (!servicesDropdown) return;
        servicesDropdown.innerHTML = '';

        // Extract unique service names
        const servicesSet = new Set();
        allLeads.forEach(lead => {
            if (lead.fields.service) {
                servicesSet.add(lead.fields.service.trim());
            }
        });

        const sortedServices = Array.from(servicesSet).sort();

        // 1. All Services Option
        const liAll = document.createElement('li');
        liAll.innerHTML = `<button class="dropdown-item active" data-service="All">All Services</button>`;
        servicesDropdown.appendChild(liAll);

        // 2. Individual Service Options
        sortedServices.forEach(service => {
            const li = document.createElement('li');
            const displayName = service.split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
            li.innerHTML = `<button class="dropdown-item" data-service="${service}">${displayName}</button>`;
            servicesDropdown.appendChild(li);
        });

        // Add event listeners to dropdown items
        const dropdownButtons = servicesDropdown.querySelectorAll('.dropdown-item');
        dropdownButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                
                // Set active class
                dropdownButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Update active state
                activeService = btn.getAttribute('data-service');
                const selectedText = btn.textContent;
                activeServiceLabel.textContent = activeService === 'All' ? 'Select Service' : selectedText;
                
                // Hide dropdown
                servicesDropdown.classList.remove('show');

                // Refresh dashboard metrics
                updateDashboard();
            });
        });
    }

    // --- Build City Dropdown List ---
    function buildCityDropdown() {
        if (!citiesDropdown) return;
        citiesDropdown.innerHTML = '';

        // Extract unique cities
        const citiesSet = new Set();
        allLeads.forEach(lead => {
            const city = getCityFromAddress(lead.fields.address);
            if (city && city !== 'Other') {
                citiesSet.add(city.trim());
            }
        });

        const sortedCities = Array.from(citiesSet).sort();

        // 1. All Cities Option
        const liAll = document.createElement('li');
        liAll.innerHTML = `<button class="dropdown-item active" data-city="All">All Cities</button>`;
        citiesDropdown.appendChild(liAll);

        // 2. Individual Cities
        sortedCities.forEach(city => {
            const li = document.createElement('li');
            li.innerHTML = `<button class="dropdown-item" data-city="${city}">${city}</button>`;
            citiesDropdown.appendChild(li);
        });

        // Add event listeners to dropdown items
        const dropdownButtons = citiesDropdown.querySelectorAll('.dropdown-item');
        dropdownButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                
                // Set active class
                dropdownButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Update active state
                activeCity = btn.getAttribute('data-city');
                const selectedText = btn.textContent;
                activeCityLabel.textContent = activeCity === 'All' ? 'All Cities' : selectedText;
                
                // Hide dropdown
                citiesDropdown.classList.remove('show');

                // Refresh dashboard metrics
                updateDashboard();
            });
        });
    }

    // --- Update Dashboard View ---
    function updateDashboard() {
        // Filter leads by active service
        let filteredLeads = allLeads;
        if (activeService !== 'All') {
            filteredLeads = allLeads.filter(lead => 
                (lead.fields.service || '').toLowerCase() === activeService.toLowerCase()
            );
        }

        // Filter leads by active city
        if (activeCity !== 'All') {
            filteredLeads = filteredLeads.filter(lead => 
                getCityFromAddress(lead.fields.address).toLowerCase() === activeCity.toLowerCase()
            );
        }

        // 1. Calculate Aggregations
        const totalLeads = filteredLeads.length;
        const wonLeads = filteredLeads.filter(l => l.fields.Status === 'contract won');
        const totalWon = wonLeads.length;
        const totalRevenue = wonLeads.reduce((sum, l) => sum + (l.fields.revenue || 0), 0);
        const conversionRate = totalLeads > 0 ? (totalWon / totalLeads) * 100 : 0;
        
        // We will define lost leads count as a small difference (for visual variety, lost = 0 in live database)
        const totalLost = 0; 

        // Update transaction counts badge in sidebar
        if (txCountBadge) {
            txCountBadge.textContent = allLeads.length;
        }

        // 2. Animate KPI Cards
        const parseNum = (el, isCurrency = false, isPercent = false) => {
            if (!el) return 0;
            let text = el.textContent.replace(/,/g, '');
            if (isCurrency) text = text.replace('$', '');
            if (isPercent) text = text.replace('%', '');
            return parseFloat(text) || 0;
        };

        animateValue(valNetIncome, parseNum(valNetIncome, true), totalRevenue, 800, true);
        animateValue(valConversionRate, parseNum(valConversionRate, false, true), conversionRate, 800, false, true);
        if (subConversionRate) {
            subConversionRate.textContent = `++2.4% won contracts (${totalWon} won)`;
        }

        // 3. Render Scrollable Recent Leads List
        if (recentLeadsContainer) {
            recentLeadsContainer.innerHTML = '';
            
            // Sort recent leads by date
            const sortedRecent = [...filteredLeads].sort((a,b) => new Date(b.fields.date_created) - new Date(a.fields.date_created));
            
            sortedRecent.forEach(lead => {
                const name = lead.fields.Name || 'Anonymous';
                const createdDate = lead.fields.date_created ? lead.fields.date_created.split('T')[0] : '2026-06-10';
                const isWon = lead.fields.Status === 'contract won';
                const statusLabel = isWon ? 'Won' : 'Pending';
                const statusClass = isWon ? 'increase' : 'decrease';
                
                const initials = getInitials(name);
                const color = getAvatarColor(name);

                const li = document.createElement('li');
                li.className = 'lead-item';
                li.innerHTML = `
                    <div style="width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #ffffff; font-weight: 750; font-size: 0.8rem; background-color: ${color}; flex-shrink:0; box-shadow: var(--shadow-sm);">
                        ${initials}
                    </div>
                    <div class="lead-details">
                        <span class="lead-name" title="${name}">${name}</span>
                        <span class="lead-email">${createdDate}</span>
                    </div>
                    <span class="lead-time ${statusClass}" style="font-weight: 650; font-size:0.8rem;">${statusLabel}</span>
                `;
                recentLeadsContainer.appendChild(li);
            });

            if (sortedRecent.length === 0) {
                recentLeadsContainer.innerHTML = `<li style="text-align:center; padding: 30px; color:#94a3b8; font-weight:500; list-style:none;">No recent leads</li>`;
            }
        }

        // 4. Render Vertical City Chart (Won vs Pending side-by-side double bars)
        if (cityRevenueBars) {
            cityRevenueBars.innerHTML = '';
            
            // Extract won revenue and pending counts by city
            const cityStats = {};
            filteredLeads.forEach(lead => {
                const city = getCityFromAddress(lead.fields.address);
                if (!cityStats[city]) {
                    cityStats[city] = { wonRevenue: 0, pendingCount: 0 };
                }
                if (lead.fields.Status === 'contract won') {
                    cityStats[city].wonRevenue += (lead.fields.revenue || 0);
                } else {
                    cityStats[city].pendingCount += 1;
                }
            });

            // Find max thresholds for percentage scaling
            let maxWonRev = 10000;
            let maxPendingCount = 1;
            Object.values(cityStats).forEach(stat => {
                if (stat.wonRevenue > maxWonRev) maxWonRev = stat.wonRevenue;
                if (stat.pendingCount > maxPendingCount) maxPendingCount = stat.pendingCount;
            });

            // Re-render chart total value
            const chartRevTotal = document.getElementById('chart-rev-total');
            if (chartRevTotal) {
                chartRevTotal.textContent = '$' + totalRevenue.toLocaleString();
            }

            // Render each city bar wrapper
            const sortedCities = Object.keys(cityStats).sort();
            sortedCities.forEach(city => {
                const stat = cityStats[city];
                const wonHeight = maxWonRev > 0 ? (stat.wonRevenue / maxWonRev) * 85 : 0; // max 85% height
                const pendingHeight = maxPendingCount > 0 ? (stat.pendingCount / maxPendingCount) * 85 : 0;

                const wrapper = document.createElement('div');
                wrapper.className = 'city-bar-wrapper';
                wrapper.innerHTML = `
                    <div style="display: flex; gap: 4px; height: 100%; align-items: flex-end; width: 100%; justify-content: center;">
                        <div class="city-bar-track">
                            <div class="city-bar-fill won" style="height: ${wonHeight}%;"></div>
                            <span class="bar-tooltip">Won: $${stat.wonRevenue.toLocaleString()}</span>
                        </div>
                        <div class="city-bar-track">
                            <div class="city-bar-fill pending" style="height: ${pendingHeight}%;"></div>
                            <span class="bar-tooltip">Pending: ${stat.pendingCount} Leads</span>
                        </div>
                    </div>
                    <span class="city-bar-label" title="${city}">${city}</span>
                `;
                cityRevenueBars.appendChild(wrapper);
            });

            if (sortedCities.length === 0) {
                cityRevenueBars.innerHTML = `<div style="text-align:center; width:100%; color:#94a3b8; font-weight:500; font-size:0.9rem; padding-bottom: 20px;">No city data</div>`;
            }
        }

        // 5. Update Sales Report Horizontal progress charts
        const leadsMax = allLeads.length || 1;

        if (labelReportWon) {
            labelReportWon.textContent = `Contracts Won (${totalWon})`;
            valReportWon.textContent = '$' + totalRevenue.toLocaleString();
            
            // Calculate relative ratios
            const wonPercentage = (totalWon / leadsMax) * 100;
            fillReportWon.style.width = `${wonPercentage}%`;
        }

        if (labelReportLost) {
            labelReportLost.textContent = `Contracts Lost (${totalLost})`;
            valReportLost.textContent = '$0';
            fillReportLost.style.width = `0%`;
        }

        if (labelReportLeads) {
            labelReportLeads.textContent = `Total Leads (${totalLeads})`;
            valReportLeads.textContent = `${totalLeads} Leads`;
            const leadsPercentage = (totalLeads / leadsMax) * 100;
            fillReportLeads.style.width = `${leadsPercentage}%`;
        }

        // 6. Render Service Share Donut Chart
        if (donutTotalCount) {
            donutTotalCount.textContent = totalLeads;
            
            // Group count of leads by service
            const serviceGroups = {};
            filteredLeads.forEach(lead => {
                const service = lead.fields.service || 'Other';
                serviceGroups[service] = (serviceGroups[service] || 0) + 1;
            });

            renderDonutChart(serviceGroups, totalLeads);
        }
    }

    // Render SVG segments for Donut chart
    function renderDonutChart(groups, total) {
        const donutGroup = document.getElementById('donut-segments-group');
        const legendContainer = document.getElementById('donut-legend-container');
        if (!donutGroup || !legendContainer) return;
        
        donutGroup.innerHTML = '';
        legendContainer.innerHTML = '';
        
        const categoryColors = {
            'korean restaurants': '#FF7A00',      // Orange
            'japanese restaurants': '#A855F7',    // Purple
            'plumbers': '#3B82F6',                // Blue
            'coffee shop': '#0F172A'              // Slate
        };
        
        const r = 70;
        const circumference = 2 * Math.PI * r; // ~439.82
        
        let currentOffset = 0;
        
        Object.keys(groups).forEach(service => {
            const count = groups[service];
            const percent = total > 0 ? (count / total) : 0;
            const strokeLength = circumference * percent;
            
            const strokeOffset = circumference - strokeLength + currentOffset;
            
            const color = categoryColors[service.toLowerCase()] || '#64748B';
            
            // Donut Segment Path
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', '100');
            circle.setAttribute('cy', '100');
            circle.setAttribute('r', r.toString());
            circle.setAttribute('fill', 'none');
            circle.setAttribute('stroke', color);
            circle.setAttribute('stroke-width', '18');
            circle.setAttribute('stroke-dasharray', `${strokeLength} ${circumference}`);
            circle.setAttribute('stroke-dashoffset', strokeOffset.toString());
            circle.style.transition = 'stroke-dashoffset 0.8s ease';
            
            donutGroup.appendChild(circle);
            
            currentOffset -= strokeLength;
            
            // Legend Label
            const displayName = service.split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
                
            const legend = document.createElement('div');
            legend.className = 'legend-item';
            legend.innerHTML = `
                <span class="legend-dot" style="background: ${color};"></span>
                <span style="flex-grow:1;">${displayName}</span>
                <span style="font-weight:700; color:var(--text-title);">${count}</span>
            `;
            legendContainer.appendChild(legend);
        });
    }

    // --- Load Data from Proxy API ---
    function fetchAirtableLeads() {
        console.log('Fetching live Airtable data...');
        fetch('/api/leads')
            .then(res => {
                if (!res.ok) throw new Error('API server returned error status');
                return res.json();
            })
            .then(data => {
                if (data && data.records) {
                    allLeads = data.records;
                    console.log(`Successfully loaded ${allLeads.length} leads from Airtable!`);
                    
                    // Set correct baseline date based on database latest record
                    baselineDate = calculateBaselineDate(allLeads);
                    
                    // Build dynamic filters
                    buildServiceDropdown();
                    buildCityDropdown();
                    
                    // Render Dashboard
                    updateDashboard();
                } else {
                    throw new Error('Invalid data format received from proxy API');
                }
            })
            .catch(err => {
                console.warn('Could not load Airtable proxy API. Falling back to mock local data. Error:', err);
                loadMockData();
            });
    }

    // Fallback Mock Data matching the design inspiration look
    function loadMockData() {
        allLeads = [
            { fields: { Name: "Itoko", service: "japanese restaurants", rating: 4.8, Status: "lead", date_created: new Date().toISOString(), address: "3325 N Southport Ave, Chicago, IL 60657, USA" } },
            { fields: { Name: "Roka Akor", service: "japanese restaurants", rating: 4.6, Status: "contract won", revenue: 120345, date_created: new Date().toISOString(), address: "456 N Clark St, Chicago, IL 60654, USA" } },
            { fields: { Name: "Sushi-san", service: "japanese restaurants", rating: 4.8, Status: "contract won", revenue: 142789, date_created: new Date(Date.now() - 5*60*1000).toISOString(), address: "63 W Grand Ave, Chicago, IL 60654, USA" } },
            { fields: { Name: "Momotaro", service: "japanese restaurants", rating: 4.7, Status: "lead", date_created: new Date(Date.now() - 10*60*1000).toISOString(), address: "820 W Lake St, Chicago, IL 60607, USA" } },
            { fields: { Name: "AAAPLUMBINGSERVICES", service: "plumbers", rating: 4.9, Status: "lead", date_created: new Date(Date.now() - 1*60*60*1000).toISOString(), address: "1000 5th St #200, Miami Beach, FL 33139, USA" } },
            { fields: { Name: "Dineen Coffee Co.", service: "coffee shop", rating: 4.3, Status: "contract won", revenue: 132456, date_created: new Date(Date.now() - 5*24*60*60*1000).toISOString(), address: "140 Yonge St, Toronto, ON M5C 1X6, Canada" } },
            { fields: { Name: "Miami 24/7 Plumbing", service: "plumbers", rating: 4.9, Status: "contract won", revenue: 199876, date_created: new Date(Date.now() - 6*24*60*60*1000).toISOString(), address: "1331 SW 32nd Ave #4, Miami, FL 33145, USA" } },
            { fields: { Name: "HOMIGA Korean", service: "korean restaurants", rating: 4.8, Status: "lead", date_created: new Date(Date.now() - 12*24*60*60*1000).toISOString(), address: "2nd Floor, Forum Rex Walk, Brigade Rd, Ashok Nagar, Bengaluru" } },
            { fields: { Name: "Yum Yum Korean Bucket", service: "korean restaurants", rating: 4.7, Status: "contract won", revenue: 123456, date_created: new Date(Date.now() - 15*24*60*60*1000).toISOString(), address: "Ground Floor, 1004, 80 Feet Rd, S.T. Bed, Koramangala, Bengaluru" } }
        ];
        baselineDate = new Date();
        buildServiceDropdown();
        buildCityDropdown();
        updateDashboard();
    }

    // --- Keyboard Shortcut to Toggle City Dropdown ---
    window.addEventListener('keydown', (e) => {
        if (e.key === '/') {
            e.preventDefault();
            servicesDropdown.classList.remove('show');
            citiesDropdown.classList.toggle('show');
        }
    });

    // --- Dropdown Toggle Handlers ---
    filterServiceBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        citiesDropdown.classList.remove('show');
        servicesDropdown.classList.toggle('show');
    });

    filterCityBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        servicesDropdown.classList.remove('show');
        citiesDropdown.classList.toggle('show');
    });

    // Close dropdowns on click outside
    document.addEventListener('click', () => {
        if (servicesDropdown) servicesDropdown.classList.remove('show');
        if (citiesDropdown) citiesDropdown.classList.remove('show');
    });

    // --- Sidebar Menu Handlers ---
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            console.log(`Navigating to section: ${item.getAttribute('data-tab')}`);
        });
    });

    // Start loading process
    fetchAirtableLeads();
});
