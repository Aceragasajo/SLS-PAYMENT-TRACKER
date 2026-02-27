import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, push, onValue, set, remove } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDtedJrLhPrlrky44mCKTLfcWw_bbSEclM",
  authDomain: "sls-portal.firebaseapp.com",
  databaseURL: "https://sls-portal-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "sls-portal",
  storageBucket: "sls-portal.firebasestorage.app",
  messagingSenderId: "648336803066",
  appId: "1:648336803066:web:6c0bd584264ed2a19e7543",
  measurementId: "G-PDD33VCVHC"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let payments = []; 
let editKey = null;

// Set Favicon for all pages
const setFavicon = () => {
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.getElementsByTagName('head')[0].appendChild(link);
    }
    link.href = 'SLS.png';
};
setFavicon();

window.initAdmin = () => { loadAdmin(); };
window.initStudent = () => { loadStudentView(); };

window.login = () => {
    const u = document.getElementById("username").value.trim();
    const p = document.getElementById("password").value.trim();
    const strands = ["STEM", "ABM", "HUMSS", "GAS", "TVL-ICT (CA/CP)", "TVL-ICT (CS)", "TVL-HE", "AD"];

    if (u === "admin" && p === "admin123") {
        localStorage.setItem("userStrand", "ADMIN");
        window.location.href = "admin.html";
    } else if (strands.includes(u) && p === "student123") {
        localStorage.setItem("userStrand", u);
        window.location.href = "student.html";
    } else {
        alert("Invalid Credentials!");
    }
};

onValue(ref(db, 'payments'), (snapshot) => {
    const data = snapshot.val();
    payments = [];
    if (data) {
        Object.keys(data).forEach(key => payments.push({ firebaseKey: key, ...data[key] }));
    }
    if (document.getElementById("adminTableBody")) loadAdmin();
    if (document.getElementById("studentTableBody")) loadStudentView();
});

window.savePayment = async () => {
    const studentID = document.getElementById("studentID").value;
    const name = document.getElementById("name").value;
    const amount = document.getElementById("amount").value;

    if (!studentID || !name || !amount) return alert("Fill in required fields!");

    const data = {
        studentID, name,
        strand: document.getElementById("strand").value,
        section: document.getElementById("section").value,
        event: document.getElementById("eventType").value,
        amount: parseFloat(amount),
        dateCreated: new Date().toISOString().split('T')[0]
    };

    if (editKey === null) {
        await push(ref(db, 'payments'), data);
    } else {
        await set(ref(db, 'payments/' + editKey), data);
        editKey = null;
    }
    window.resetForm();
};

window.resetForm = () => {
    editKey = null;
    document.getElementById("studentID").value = "";
    document.getElementById("name").value = "";
    document.getElementById("section").value = "";
    document.getElementById("eventType").value = "";
    document.getElementById("amount").value = "";
    document.getElementById("saveBtn").textContent = "Save Payment Record";
    if(document.getElementById("cancelBtn")) document.getElementById("cancelBtn").style.display = "none";
};

window.deleteRecord = async (key) => {
    if (confirm("Delete this record permanently?")) await remove(ref(db, 'payments/' + key));
};

window.editRecord = (index) => {
    const p = payments[index];
    document.getElementById("studentID").value = p.studentID;
    document.getElementById("name").value = p.name;
    document.getElementById("strand").value = p.strand;
    document.getElementById("section").value = p.section;
    document.getElementById("eventType").value = p.event;
    document.getElementById("amount").value = p.amount;
    editKey = p.firebaseKey;
    document.getElementById("saveBtn").textContent = "Update Record Now";
    if(document.getElementById("cancelBtn")) document.getElementById("cancelBtn").style.display = "inline-block";
};

function loadAdmin() {
    const tbody = document.getElementById("adminTableBody");
    const search = (document.getElementById("searchBox")?.value || "").toLowerCase();
    const dateF = document.getElementById("dateFilter")?.value || "";
    if (!tbody) return;
    
    tbody.innerHTML = "";
    let total = 0;

    payments.forEach((p, i) => {
        if ((p.name.toLowerCase().includes(search) || p.studentID.includes(search)) && (!dateF || p.dateCreated === dateF)) {
            total += p.amount;
            tbody.innerHTML += `<tr>
                <td>${p.dateCreated}</td><td>${p.studentID}</td><td>${p.name}</td><td>${p.strand}</td>
                <td>₱${p.amount.toLocaleString()}</td>
                <td>
                    <button class="edit-btn" onclick="window.editRecord(${i})">Edit</button>
                    <button class="del-btn" onclick="window.deleteRecord('${p.firebaseKey}')">Delete</button>
                </td></tr>`;
        }
    });
    document.getElementById("totalVal").textContent = "₱" + total.toLocaleString();
    document.getElementById("countVal").textContent = payments.length;
}

function loadStudentView() {
    const tbody = document.getElementById("studentTableBody");
    const userStrand = localStorage.getItem("userStrand");
    const search = (document.getElementById("searchBox")?.value || "").toLowerCase();
    const dateF = document.getElementById("dateFilter")?.value || "";
    
    if (!tbody || !userStrand) return;

    document.getElementById("strandTitle").textContent = userStrand + " Portal";
    tbody.innerHTML = "";
    let sTotal = 0;
    let sCount = 0;

    payments.filter(p => p.strand === userStrand).forEach(p => {
        if ((p.name.toLowerCase().includes(search) || p.studentID.includes(search)) && (!dateF || p.dateCreated === dateF)) {
            tbody.innerHTML += `<tr>
                <td>${p.dateCreated}</td><td>${p.studentID}</td><td>${p.name}</td>
                <td>${p.section}</td><td>${p.event}</td><td>₱${p.amount.toLocaleString()}</td>
            </tr>`;
            sTotal += p.amount;
            sCount++;
        }
    });
    document.getElementById("totalVal").textContent = "₱" + sTotal.toLocaleString();
    document.getElementById("countVal").textContent = sCount;
}

// ================== FIXED REPORT GENERATOR WITH LOGO ==================
window.generateReport = () => {
    const strandTotals = {};
    let grandTotal = 0;
    payments.forEach(p => {
        const amt = parseFloat(p.amount) || 0;
        strandTotals[p.strand] = (strandTotals[p.strand] || 0) + amt;
        grandTotal += amt;
    });

    const win = window.open('', '_blank');
    win.document.write(`
        <html>
        <head>
            <title>ACT SHS Collection Report</title>
            <style>
                body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #333; }
                .report-header { display: flex; align-items: center; border-bottom: 3px solid #003366; padding-bottom: 20px; margin-bottom: 30px; }
                .logo { width: 80px; height: 80px; margin-right: 20px; object-fit: contain; }
                .header-text h1 { margin: 0; color: #003366; font-size: 28px; }
                .header-text p { margin: 5px 0 0 0; font-weight: bold; color: #666; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 16px; }
                th, td { border: 1px solid #ddd; padding: 15px; text-align: left; }
                th { background: #003366; color: white; text-transform: uppercase; letter-spacing: 1px; }
                tr:nth-child(even) { background: #f9f9f9; }
                .total-row { font-weight: bold; background: #eee !important; font-size: 1.1em; }
                .footer { margin-top: 50px; border-top: 1px solid #ccc; padding-top: 20px; display: flex; justify-content: space-between; font-size: 0.9em; }
            </style>
        </head>
        <body>
            <div class="report-header">
                <img src="SLS.png" class="logo" onerror="this.src='https://via.placeholder.com/80?text=Logo'">
                <div class="header-text">
                    <h1>ACT SHS Student Ledger</h1>
                    <p>Collection Summary Report - ${new Date().toLocaleDateString()}</p>
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Strand / Department</th>
                        <th style="text-align:right;">Total Amount Collected</th>
                    </tr>
                </thead>
                <tbody>
                    ${Object.keys(strandTotals).length > 0 ? 
                        Object.keys(strandTotals).map(s => `
                            <tr>
                                <td>${s}</td>
                                <td style="text-align:right;">₱${strandTotals[s].toLocaleString()}</td>
                            </tr>
                        `).join('') : 
                        '<tr><td colspan="2" style="text-align:center;">No records available.</td></tr>'
                    }
                    <tr class="total-row">
                        <td>GRAND TOTAL</td>
                        <td style="text-align:right;">₱${grandTotal.toLocaleString()}</td>
                    </tr>
                </tbody>
            </table>
            <div class="footer">
                <p>Generated by: SLS Portal Admin</p>
                <p>Report Date: ${new Date().toLocaleString()}</p>
            </div>
            <script>window.onload = () => { setTimeout(() => { window.print(); }, 500); };</script>
        </body></html>`);
    win.document.close();
};

window.logout = () => { localStorage.clear(); window.location.href = "index.html"; };