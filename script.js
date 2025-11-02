document.addEventListener('DOMContentLoaded', () => {
    // --- CODE FOR IMAGE UPLOAD ADDED HERE ---
    const imageUpload = document.getElementById('image-upload');
    const cvPhoto = document.getElementById('cv-photo');

    imageUpload.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            
            reader.onload = function(event) {
                cvPhoto.src = event.target.result;
                cvPhoto.style.display = 'block'; // Make the image visible
            }
            
            reader.readAsDataURL(e.target.files[0]);
        }
    });

    // --- ELEMENT SELECTORS ---
    const formContainer = document.getElementById('form-container');
    const cvSectionsContainer = document.getElementById('cv-sections-container');
    const cvPreview = document.getElementById('cv-preview');

    // --- FORMATTING CONTROLS ---
    const controls = {
        fontSize: { slider: 'font-size-slider', value: 'font-size-value', unit: 'pt', property: '--base-font-size' },
        lineHeight: { slider: 'line-height-slider', value: 'line-height-value', unit: '', property: '--base-line-height' },
        entrySpacing: { slider: 'entry-spacing-slider', value: 'entry-spacing-value', unit: 'rem', property: '--base-entry-spacing' },
        mainTitleSize: { slider: 'main-title-size-slider', value: 'main-title-size-value', unit: 'rem', property: '--base-title-font-size' },
        sectionTitleSize: { slider: 'section-title-size-slider', value: 'section-title-size-value', unit: 'rem', property: '--base-section-title-font-size' }
    };
    Object.values(controls).forEach(control => {
        const slider = document.getElementById(control.slider);
        const valueSpan = document.getElementById(control.value);
        slider.addEventListener('input', (e) => {
            const value = e.target.value;
            cvPreview.style.setProperty(control.property, value + control.unit);
            valueSpan.textContent = value + (control.unit || '');
        });
    });
    const colorFontControls = {
        mainTitleColor: { picker: 'main-title-color-picker', property: '--main-title-color' },
        sectionTitleColor: { picker: 'section-title-color-picker', property: '--section-title-color' },
        mainTitleFont: { picker: 'main-title-font-select', property: '--main-title-font' },
        bodyFont: { picker: 'section-title-font-select', property: '--body-font' }
    };
    Object.values(colorFontControls).forEach(control => {
        const picker = document.getElementById(control.picker);
        picker.addEventListener('input', (e) => {
            cvPreview.style.setProperty(control.property, e.target.value);
        });
    });

    let sectionIdCounter = 0;

    // --- EVENT LISTENERS ---
    document.getElementById('add-section-btn').addEventListener('click', () => {
        const sectionType = document.getElementById('add-section-select').value;
        if (sectionType) {
            const title = sectionType === 'portfolio' ? 'RESEARCH AND PROJECTS' : 'New Section';
            createSection(sectionType, title, []);
        }
    });
    formContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-add-entry')) {
            const section = e.target.closest('.control-section');
            const sectionType = e.target.dataset.sectionType;
            createEntry(section.dataset.sectionId, {}, sectionType);
        }
        if (e.target.classList.contains('btn-remove-entry')) {
            const entryItem = e.target.closest('.entry-item');
            document.querySelector(`.cv-entry[data-entry-id="${entryItem.dataset.entryId}"]`).remove();
            entryItem.remove();
        }
        if (e.target.classList.contains('btn-remove-section')) {
            const section = e.target.closest('.control-section');
            document.querySelector(`.cv-section[data-section-id="${section.dataset.sectionId}"]`).remove();
            section.remove();
        }
    });
    
    formContainer.addEventListener('input', (e) => {
        const targetId = e.target.dataset.cvTarget;
        if (targetId) {
            const targetEl = document.querySelector(targetId);
            if (targetEl) {
                targetEl.innerHTML = e.target.value.replace(/\n/g, '<br>');
            }
        }
        const hrefTargetId = e.target.dataset.cvTargetHref;
        if (hrefTargetId) {
            const targetEl = document.querySelector(hrefTargetId);
            if(targetEl) {
                targetEl.href = e.target.value;
            }
        }
    });

    // --- PDF & COPY FUNCTIONALITY ---
  document.getElementById('download-pdf').addEventListener('click', async () => {
        const button = document.getElementById('download-pdf');
        button.textContent = "Preparing...";
        button.disabled = true;
        try {
            const name = document.getElementById('cv-name').textContent || 'CV';
            const options = {
                margin: [10, 0, 15, 0], // Values are: [Top, Right, Bottom, Left] in mm
                filename: `${name.replace(/\s+/g, '_')}_CV.pdf`,
                image: { type: 'jpeg', quality: 1.0 },
                html2canvas: { scale: 4, useCORS: true, logging: false },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };
            await html2pdf().from(cvPreview).set(options).save();
        } catch (error) {
            console.error("PDF generation failed:", error);
            alert("PDF generation failed. Check the console for errors.");
        } finally {
            button.textContent = "Download PDF";
            button.disabled = false;
        }
    });
    document.getElementById('copy-text').addEventListener('click', () => { /* Add copy logic here if needed */ });


    // --- DYNAMIC SECTION & ENTRY CREATION ---
    function createSection(type, title, entries = []) {
        sectionIdCounter++;
        const sectionId = `section-${sectionIdCounter}`;
        const formSection = document.createElement('div');
        formSection.className = 'control-section';
        formSection.dataset.sectionId = sectionId;
        formSection.innerHTML = `
            <h3><input type="text" class="section-title-input" value="${title}" data-cv-target="#${sectionId}-title-text"></h3>
            <div class="entries-container"></div>
            <button class="button btn-add-entry" data-section-type="${type}">+ Add Entry</button>
            <button class="button btn-danger btn-remove-section">Remove Section</button>
        `;
        formContainer.appendChild(formSection);

        const cvSection = document.createElement('div');
        cvSection.className = 'cv-section';
        cvSection.dataset.sectionId = sectionId;
        cvSection.dataset.sectionType = type; 
        cvSection.innerHTML = `<h2><span id="${sectionId}-title-text">${title}</span></h2><div class="cv-entries-container"></div>`;
        cvSectionsContainer.appendChild(cvSection);

        if (entries.length === 0) {
            createEntry(sectionId, {}, type);
        } else {
            entries.forEach(entryData => createEntry(sectionId, entryData, type));
        }
    }
    
    function createEntry(sectionId, data, sectionType) {
        const formEntryContainer = document.querySelector(`.control-section[data-section-id="${sectionId}"] .entries-container`);
        const cvEntryContainer = document.querySelector(`.cv-section[data-section-id="${sectionId}"] .cv-entries-container`);
        const entryId = `${sectionId}-entry-${Date.now()}`;
        const formEntry = document.createElement('div');
        formEntry.className = 'entry-item';
        formEntry.dataset.entryId = entryId;

        const cvEntryTable = document.createElement('table');
        cvEntryTable.className = 'cv-entry';
        cvEntryTable.dataset.entryId = entryId;

        if (sectionType === 'portfolio') {
            formEntry.innerHTML = `
                <label>Project Title</label>
                <input type="text" value="${data.title || ''}" data-cv-target="#${entryId}-title-text">
                <label>Project Link (URL)</label>
                <input type="url" value="${data.link || ''}" data-cv-target-href="#${entryId}-title-link">
                <label>Description (use * for bullet points)</label>
                <textarea data-cv-target="#${entryId}-desc">${data.description || ''}</textarea>
                <button class="button btn-danger btn-remove-entry">Remove Entry</button>
            `;
            
            const contentHTML = `
                <div class="entry-title">
                    <a href="${data.link || '#'}" target="_blank" id="${entryId}-title-link">
                        <span id="${entryId}-title-text">${data.title || 'Project Title'}</span>
                    </a>
                </div>
                <div class="entry-description" id="${entryId}-desc"><ul>${(data.description || '').split('*').filter(s => s.trim()).map(item => `<li>${item.trim()}</li>`).join('')}</ul></div>
            `;
            const row = cvEntryTable.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 2; 
            cell.innerHTML = contentHTML;

        } else { // Standard entry for all other sections
            formEntry.innerHTML = `
                <label>Title / Degree</label>
                <input type="text" value="${data.title || ''}" data-cv-target="#${entryId}-title">
                <label>Subtitle / Institution</label>
                <input type="text" value="${data.subtitle || ''}" data-cv-target="#${entryId}-subtitle">
                <label>Location</label>
                <input type="text" value="${data.location || ''}" data-cv-target="#${entryId}-location">
                <label>Date</label>
                <input type="text" value="${data.date || ''}" data-cv-target="#${entryId}-date">
                <label>Description (use * for bullet points)</label>
                <textarea data-cv-target="#${entryId}-desc">${data.description || ''}</textarea>
                <button class="button btn-danger btn-remove-entry">Remove Entry</button>
            `;
            
            const contentHTML = `
                <div class="entry-title" id="${entryId}-title">${data.title || ''}</div>
                <div class="entry-subtitle" id="${entryId}-subtitle">${data.subtitle || ''}</div>
                <div class="entry-description" id="${entryId}-desc"><ul>${(data.description || '').split('*').filter(s => s.trim()).map(item => `<li>${item.trim()}</li>`).join('')}</ul></div>
            `;
            const detailsHTML = `
                <div id="${entryId}-location">${data.location || ''}</div>
                <div id="${entryId}-date">${data.date || ''}</div>
            `;

            const sectionTitle = cvEntryContainer.previousElementSibling.textContent;
            if (sectionTitle === "TECHNICAL SKILLS" || sectionTitle === "LANGUAGE SKILLS") {
                const row = cvEntryTable.insertRow();
                const cell = row.insertCell();
                cell.colSpan = 2;
                cell.innerHTML = contentHTML;
            } else {
                const row = cvEntryTable.insertRow();
                const cell1 = row.insertCell();
                const cell2 = row.insertCell();
                cell1.className = 'entry-content-cell';
                cell1.innerHTML = contentHTML;
                cell2.className = 'entry-details-cell';
                cell2.innerHTML = detailsHTML;
            }
        }
        
        formEntryContainer.appendChild(formEntry);
        cvEntryContainer.appendChild(cvEntryTable);

        const descTextarea = formEntry.querySelector('textarea');
        const descPreview = document.getElementById(`${entryId}-desc`);
        if (descTextarea && descPreview) {
            descTextarea.addEventListener('input', e => {
                const listItems = e.target.value.split('*').filter(s => s.trim()).map(item => `<li>${item.trim()}</li>`).join('');
                descPreview.innerHTML = `<ul>${listItems}</ul>`;
            });
        }
    }

    // --- INITIAL CV POPULATION WITH FULL DATA ---
    function populateInitialCv() {
        const initialData = {
            "EDUCATION AND TRAINING": [
                { type: 'custom', data: { title: 'Master of Science in Computer Science with Data Science', subtitle: 'University of Wolverhampton', location: 'United Kingdom', date: '03/2025 – Current' } },
                { type: 'custom', data: { title: 'Master in International Development (Economic Development Policy and Management)', subtitle: 'Nagoya University', location: 'Nagoya, Japan', date: '04/2025 – Current' } },
                { type: 'custom', data: { title: 'Master in Business Administration', subtitle: 'Çankırı Karatekin University', location: 'Çankırı, Türkiye', date: '09/2020 – 08/2022' } },
                { type: 'custom', data: { title: 'Bachelor in Business Administration (BBA)', subtitle: 'University of Djibouti', location: 'Djibouti city, Djibouti', date: '07/2017 – 08/2020' } },
                { type: 'custom', data: { title: 'High School Degree in Economics and Sociology', subtitle: 'Hodan 4 High School', location: 'Djibouti city, Djibouti', date: '09/2014 – 06/2017' } }
            ],
            "WORK EXPERIENCE": [
                { type: 'custom', data: { title: 'Economic Affair Internship (5 months)', subtitle: 'United Nation (Economic and Social Commission for Asia and the Pacific)', location: 'Bangkok, Thailand', date: '12/2024 – 04/2025', description: '* Contributed to the Survey 2025 Book\n* Researched Decarbonization Strategies\n* Worked on Data analysis with Python and R' } },
                { type: 'custom', data: { title: 'Financial and Data Analyst (7 months)', subtitle: 'Law Firm Tegegne', location: 'Djibouti city, Djibouti', date: '09/2021 – 03/2022', description: '* Performing Quarterly Financial Check-Ups\n* Data Analysis with Python and Rstudio' } },
                { type: 'custom', data: { title: 'Logistic Management Internship (2 months)', subtitle: 'Ikram International Transit', location: 'Djibouti city, Djibouti', date: '08/2022 – 09/2022', description: '* Monitoring Logistics Operations\n* Managing Relations with Suppliers\n* Inventory Management' } },
                { type: 'custom', data: { title: 'Accountant Internship (3 months)', subtitle: 'Project Miles Transportation Limited SARL', location: 'Djibouti city, Djibouti', date: '05/2022 – 07/2022', description: '* Financial Audits\n* Reconciling Bank Statements\n* Ensuring Financial Records are Accurate Throughout the Months' } }
            ],
            
            "HONOURS AND AWARDS": [
                { type: 'custom', data: { title: 'Japanese Government Scholarship (MEXT)', subtitle: 'The Ministry of Education, Culture, Sports, Science, and Technology', date: '04/2024' } },
                { type: 'custom', data: { title: 'Djiboutian Government Scholarship for Graduate Studies', subtitle: 'Minister of Higher Education and Scientific Research', date: '09/2020' } },
                { type: 'custom', data: { title: 'Public Management Certificate', subtitle: 'YALI Regional Leadership Center East Africa Program', date: '08/2022' } },
                { type: 'custom', data: { title: 'The Korean Economic Development Certificate', subtitle: 'Yonsei University, Coursera', date: '11/2022' } },
                { type: 'custom', data: { title: 'Crimes and Cybersecurity Certificate', subtitle: 'Government of India, Ministry of Home Affairs', date: '02/2022' } }
            ],
            "LANGUAGE SKILLS": [
                { type: 'custom', data: { description: `* <strong>Mother Tongue:</strong> Somali
* <strong>English:</strong> Proficient User (C1-C2)
* <strong>French:</strong> Proficient User (C1-C2)
* <strong>Arabic:</strong> Proficient User (C1-C2)
* <strong>Turkish:</strong> Basic-Independent User (B1)
* <strong>Japanese:</strong> Basic-Independent User (N3)` } }
            ],
            "TECHNICAL SKILLS": [
                { type: 'custom', data: { description: `* <strong>Programming:</strong> Python (Pandas, NumPy), R, SQL
* <strong>Statistical Software:</strong> Stata, R, SPSS, GeoDa, QGIS, EViews, Matplotlib
* <strong>GIS Software:</strong> ArcGIS, QGIS, EPANET, Google Earth Pro
* <strong>Frontend Development:</strong> React, Next.js, Tailwind CSS, framer-motion, Three.js, Vue.js
* <strong>Backend Development:</strong> Node.js, Express.js, Django, Flask, APIs, GraphQL
* <strong>Version Control:</strong> Git, GitHub, GitLab
* <strong>Data Visualization:</strong> Tableau, Power BI, Matplotlib, Seaborn
* <strong>Cloud Platforms:</strong> AWS (EC2, S3), Heroku, Vercel, CI/CD
* <strong>Other Tools:</strong> Jupyter Notebooks, Google Colab, Postman, Docker
* <strong>Office Suite:</strong> Microsoft Word, Excel, PowerPoint, Access` } }
            ],
        
               "PROJECTS": [
                { type: 'portfolio', data: { title: 'Data Visualization Portfolio', link: 'https://github.com/Sadikn7i/Data-Visualization-Portfolio', description: '* A showcase of over 70 advanced and interactive data visualizations in Python using a synthetic e-commerce dataset.\n* Leverages Plotly, Seaborn, and ipywidgets to demonstrate a full data-to-insight workflow.'}},
                { type: 'portfolio', data: { title: 'Project Nebula - Dynamic Gaming Dashboard', link: 'https://github.com/Sadikn7i/Game-Dashboard--', description: '* A futuristic, responsive gaming dashboard built with Vite, TypeScript, and Tailwind CSS.\n* Features a live 3D particle background, real-time table filtering, and smooth animations.'}},
                { type: 'portfolio', data: { title: 'Nihongo Flash - Japanese Flashcard App', link: 'https://github.com/Sadikn7i/Nihongo-Flash-cards', description: '* A modern Japanese vocabulary app using a simplified Spaced Repetition System (SRS) to optimize learning.\n* Built with pure HTML, CSS, and JavaScript with progress saved to local storage.'}},
                { type: 'portfolio', data: { title: 'Cyberpunk Project Hub - Dashboard UI', link: 'https://github.com/Sadikn7i/Dashboard-Management', description: '* A sleek, futuristic project management dashboard with a draggable Kanban board and interactive SVG progress rings.\n* Built with vanilla HTML, CSS, and JS to showcase modern UI/UX without frameworks.'}},
                { type: 'portfolio', data: { title: 'Interactive 3D Neural Network Visualization', link: 'https://github.com/Sadikn7i/codepen-p2', description: '* A real-time 3D visualization of neural networks using Three.js, featuring procedural formations and interactive energy pulse animations.'}},
                { type: 'portfolio', data: { title: 'Spotify Playlist Automator', link: 'https://github.com/Sadikn7i/python-spotify-automator', description: '* A Python command-line tool that uses the Spotify Web API to automatically generate playlists by year, artist, or genre.'}},
                { type: 'portfolio', data: { title: 'API Authentication with HMAC Signature', link: 'https://github.com/Sadikn7i/Authentication-Code', description: '* A client and Flask server demonstrating how to secure an API endpoint using a Hash-based Message Authentication Code (HMAC).'}},
                { type: 'portfolio', data: { title: 'Interactive Web Carousel', link: 'https://github.com/Sadikn7i/Carousel-cards', description: '* A responsive card carousel layered on a dynamic, high-performance Three.js animated background.'}},
                { type: 'portfolio', data: { title: 'Structural Transformation in Djibouti – Geospatial Analysis', link: 'https://github.com/Sadikn7i/djibouti-study', description: '* An assessment of Djibouti\'s structural transformation using World Bank data, applying three analytical models with Python libraries like geopandas and rasterio.'}}
                
            ],
            "PUBLICATIONS": [
                { type: 'portfolio', data: { title: 'Refugee nexus eco-capacity: examining refugee-environment dynamics and sustainable integration pathways in Djibouti', link: 'https://doi.org/10.1007/s00550-025-00565-1', description: '* Published in: Sustainability Nexus Forum (2025)\n* Co-authors: K. Aden'} },
                { type: 'portfolio', data: { title: 'Integrating sustainable finance into energy policies: A comprehensive study on the influence of green investments on energy performance in OECD nations', link: 'https://doi.org/10.1002/ijfe.3048', description: '* Published in: International Journal of Finance & Economics (2024)\n* Co-authors: B. Tekin, K. Aden'} },
                { type: 'portfolio', data: { title: 'Evidence-based exploration of macroeconomic dynamics in ensuring the sustainability of external debt: A case study of Djibouti', link: 'https://doi.org/10.1016/j.tncr.2025.200114', description: '* Published in: TTransnational Corporations Review (TNCR)  (2024)\n* Co-authors: K. Aden'} },
                { type: 'portfolio', data: { title: 'Credit Cultivation: A deep dive into the harmonies and dissonances of Macroeconomics impact on agricultural financing practices in Djibouti', link: 'https://doi.org/10.1016/j.jssas.2024.04.003', description: '* Published in: Journal of the Saudi Society of Agricultural Sciences (2024)\n* Co-authors: K. Aden'} },
                { type: 'portfolio', data: { title: 'Examination of the factors contributing to environmental degradation: does LPG consumption still matter?', link: 'https://doi.org/10.1007/s11356-023-31484-7', description: '* Published in: Environmental Science and Pollution Research (2024)\n* Co-authors: B. Tekin'} }
            ],
                "REFERENCES": [
                { type: 'custom', data: { title: 'Mr. Gaurav Joshi', subtitle: '<em>Senior Materials Manager at India Railways</em>', location: 'India' } },
                { type: 'custom', data: { title: 'Prof. Abdikarim Yussuf', subtitle: '<em>Lecturer in Accounting at Simad University</em>', location: 'Somalia' } },
                { type: 'custom', data: { title: 'Prof. Bilgehan Tekin', subtitle: '<em>Associate Professor in Business and Behavioral Finance</em>', location: 'Türkiye' } },
                { type: 'custom', data: { title: 'Prof. Christian Samen Otchia', subtitle: '<em>Associate Professor in Industrial Development</em>', location: 'Japan' } },
                { type: 'custom', data: { title: 'Mr. Michal Podolski', subtitle: '<em>Associate Economic Affairs Officer, UNESCAP</em>', location: 'Thailand' } }
            ],
        
        };

        for (const [title, entries] of Object.entries(initialData)) {
            const sectionType = entries[0]?.type || 'custom';
            const entriesData = entries.map(e => e.data);
            createSection(sectionType, title, entriesData);
        }
    }
    populateInitialCv();
});