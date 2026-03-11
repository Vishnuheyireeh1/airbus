import React, { useState } from 'react';
import { Box, Typography, Stack, Divider, Collapse } from '@mui/material';
import { UserPlus, X, Fingerprint, ShieldCheck, Briefcase, Calendar, Users } from 'lucide-react';
import { toast } from "react-toastify";
import { FileUp } from 'lucide-react';
import * as XLSX from 'xlsx';

// --- STYLED COMPONENTS ---
const FormContainer = ({ children }) => (
  <Box sx={{
    bgcolor: '#ffffff', borderRadius: '20px', border: '1px solid #e2e8f0',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)', overflow: 'hidden', mb: 4
  }}>
    {children}
  </Box>
);

const InputWrapper = ({ label, required, children }) => (
  <Box sx={{ width: '100%' }}>
    <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', ml: 1, textTransform: 'uppercase', fontSize: '10px' }}>
      {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
    </Typography>
    {children}
  </Box>
);

const commonInputStyle = {
  width: '100%', padding: '10px 16px', borderRadius: '12px', border: '1.5px solid #e2e8f0',
  fontSize: '14px', fontFamily: 'inherit', outline: 'none', transition: 'all 0.2s',
  backgroundColor: '#fff',
};

const AddUserForm = ({ 
  showForm, 
  onToggleForm, 
  onUserAdded, 
  loading,
  adminList = [] // Array of { _id, name } for the dropdown
}) => {
  const initialForm = {
    name: '', airbusPrefix: '', sopraPrefix: '', password: '', role: 'END_USER',
    siglum: '', airbusResponsiblePerson: '', jobRole: '',
    primarySkill: '', secondarySkill: '', onboardingDate: '',
    airbusId: '', employmentNo: '', adminId: '',
    sopraJoiningDate: '', airbusJoiningDate: '', lastWorkingDate: '',
    workingStatus: 'Active', loginIdentityType: 'AIRBUS'
  };

  const [form, setForm] = useState(initialForm);

  const handleAdd = async () => {
    // --- UPDATED MANDATORY VALIDATIONS ---
    const requiredFields = {
      name: "Full Name",
      airbusPrefix: "Airbus Handle",
      password: "Password",
      airbusId: "Airbus ID",
      siglum: "Siglum",
      loginIdentityType: "Login Via",
      airbusResponsiblePerson: "Responsible Person",
      employmentNo: "Employment Number"
    };

for (const [key, label] of Object.entries(requiredFields)) {
  if (!form[key]) {
    toast.error(`${label} is required!`);
    return;
  }
}

    // If Role is End User, ensure an Admin is assigned
    if (form.role === 'END_USER' && !form.adminId) {
    toast.error("Please assign a Reporting Admin for this End User.");
    }
    
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = localStorage.getItem('token');
      
      const res = await fetch(`${apiUrl}/users/create`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      });
      
      const data = await res.json();

      if (res.ok) {
        onUserAdded(data.user);
        setForm(initialForm);
        onToggleForm(false);
        toast.success("Identity created successfully");
      } else {
        toast.error(data.message || "Error creating user");      }
    } catch (err) {
        toast.error("Error connecting to server");    }
  };

  const handleExcelUpload = (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (evt) => {
    const bstr = evt.target.result;
    const wb = XLSX.read(bstr, { type: 'binary' });
    const wsname = wb.SheetNames[0];
    const ws = wb.Sheets[wsname];
    const data = XLSX.utils.sheet_to_json(ws);

    // Map Excel columns to your state fields
    const formattedUsers = data.map(u => ({
      name: u["Full Name"],
      airbusPrefix: u["Airbus Prefix"],
      sopraPrefix: u["Sopra Prefix"] || '',
      password: u["Password"]?.toString() || "Welcome@123", // Default password
      role: u["Role"] || "END_USER",
      airbusId: u["Airbus ID"]?.toString(),
      employmentNo: u["Sopra ID"]?.toString(),
      siglum: u["Siglum"],
      airbusResponsiblePerson: u["Manager"],
      loginIdentityType: u["Login Type"] || "AIRBUS",
      adminId: u["Admin ID"] || null, // You'll need the MongoID of the admin here
      workingStatus: "Active"
    }));

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = localStorage.getItem('token');
      const res = await fetch(`${apiUrl}/users/bulk-create`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ users: formattedUsers })
      });
      
      const result = await res.json();
      if (res.ok) {
        toast.success(`Success! Created ${result.results.created} users.`);
        // Optional: Refresh the parent list
        if(onUserAdded) onUserAdded(); 
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      toast.error("Bulk upload failed");
    }
  };
  reader.readAsBinaryString(file);
};


// const downloadTemplate = () => {
//   // 1. Define the template data
//   const templateData = [
//     {
//       "Full Name": "John Doe",
//       "Airbus Prefix": "jdoe",
//       "Sopra Prefix": "j.doe",
//       "Password": "Welcome@123",
//       "Role": "END_USER",
//       "Airbus ID": "7000001",
//       "Sopra ID": "10001",
//       "Siglum": "TCI1",
//       "Manager": "Manager Name",
//       "Login Type": "AIRBUS",
//       "Admin ID": "PASTE_MONGODB_ID_HERE"
//     }
//   ];

//   // 2. Create worksheet and workbook
//   const ws = XLSX.utils.json_to_sheet(templateData);
//   const wb = XLSX.utils.book_new();
//   XLSX.utils.book_append_sheet(wb, ws, "Users");

//   // 3. Trigger download
//   XLSX.writeFile(wb, "User_Upload_Template.xlsx");
// };


  return (
    <Box sx={{ mb: 3 }}>
      {/* HEADER SECTION */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h5" fontWeight={900} sx={{ color: '#0f172a', letterSpacing: '-1px' }}>
            Identity Management
          </Typography>
        </Box>

        
        <button 
          onClick={() => onToggleForm(!showForm)} 
          style={{
            display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '12px', border: 'none',
            backgroundColor: showForm ? '#f1f5f9' : '#0f172a', color: showForm ? '#0f172a' : '#fff', fontWeight: 700, cursor: 'pointer', transition: '0.3s'
          }}
        >
          {showForm ? <X size={18}/> : <UserPlus size={18}/>} 
          {showForm ? "Cancel" : "Add New User"}
        </button>
      </Stack>

      {/* COLLAPSIBLE FORM */}
      <Collapse in={showForm}>
        <FormContainer>
          <Box sx={{ p: 2.5, bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={800}>Create New Identity</Typography>
          </Box>
          

          <Box sx={{ p: 4 }}>
            <Stack spacing={4}>

              {/* <label style={{
    display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', 
    borderRadius: '12px', backgroundColor: '#ecfdf5', color: '#059669', 
    fontWeight: 700, cursor: 'pointer', border: '1px solid #d1fae5'
  }}>
    <FileUp size={18}/> Bulk Upload
    <input type="file" hidden accept=".xlsx, .xls" onChange={handleExcelUpload} />
  </label> */}
              
              {/* SECTION 1: CORE IDENTITY */}
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
                <InputWrapper label="Full Name" required>

                
                  <input 
                    style={commonInputStyle} 
                    placeholder="Enter full name" 
                    value={form.name} 
                    onChange={e => setForm({...form, name: e.target.value})} 
                  />
                </InputWrapper>
                <InputWrapper label="Airbus Handle" required>
                  <div style={{ position: 'relative' }}>
                    <input 
                      style={{...commonInputStyle, paddingRight: '100px'}} 
                      placeholder="prefix" 
                      value={form.airbusPrefix} 
                      onChange={e => setForm({...form, airbusPrefix: e.target.value})} 
                    />
                    <span style={{ position: 'absolute', right: '15px', top: '10px', color: '#94a3b8', fontSize: '11px', fontWeight: 800 }}>@airbus.com</span>
                  </div>
                </InputWrapper>
                <InputWrapper label="Password" required>
                  <input 
                    type="password" 
                    style={commonInputStyle} 
                    placeholder="••••••••"
                    value={form.password} 
                    onChange={e => setForm({...form, password: e.target.value})} 
                  />
                </InputWrapper>
              </Stack>

              <Divider />

              {/* SECTION 2: ACCESS & HIERARCHY */}
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
                <InputWrapper label="System Role">
                  <select style={commonInputStyle} value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                    <option value="END_USER">End User</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </InputWrapper>

                {/* DYNAMIC ADMIN SELECTION - Only shows for End Users */}
                {form.role === 'END_USER' && (
                  <InputWrapper label="Reporting Admin" required>
                    <select 
                      style={{...commonInputStyle, border: '1.5px solid #3b82f6'}} 
                      value={form.adminId} 
                      onChange={e => setForm({...form, adminId: e.target.value})}
                    >
                      <option value="">Select Assignee Admin</option>
                      {adminList.map(admin => (
                        <option key={admin._id} value={admin._id}>{admin.name}</option>
                      ))}
                    </select>
                  </InputWrapper>
                )}

                <InputWrapper label="Login Via" required>
                  <select style={commonInputStyle} value={form.loginIdentityType} onChange={e => setForm({...form, loginIdentityType: e.target.value})}>
                    <option value="AIRBUS">Airbus Account</option>
                    <option value="SOPRA">Sopra Steria Account</option>
                  </select>
                </InputWrapper>
                <InputWrapper label="Working Status">
                  <select style={commonInputStyle} value={form.workingStatus} onChange={e => setForm({...form, workingStatus: e.target.value})}>
                    <option value="Active">Active</option>
                    <option value="Bench">Bench</option>
                    <option value="Released">Released</option>
                  </select>
                </InputWrapper>
              </Stack>

              {/* SECTION 3: PROFESSIONAL & COMPLIANCE */}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
                <InputWrapper label="Siglum" required>
                  <input style={commonInputStyle} placeholder="Siglum" value={form.siglum} onChange={e => setForm({...form, siglum: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Airbus ID" required>
                  <input style={commonInputStyle} placeholder="Airbus ID" value={form.airbusId} onChange={e => setForm({...form, airbusId: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Employment No." required>
                  <input style={commonInputStyle} placeholder="Sopra ID" value={form.employmentNo} onChange={e => setForm({...form, employmentNo: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Airbus Responsible Person" required>
                  <input style={commonInputStyle} placeholder="Airbus Responsible Person" value={form.airbusResponsiblePerson} onChange={e => setForm({...form, airbusResponsiblePerson: e.target.value})} />
                </InputWrapper>
              </Box>

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
                <InputWrapper label="Job Role">
                  <input style={commonInputStyle} value={form.jobRole} onChange={e => setForm({...form, jobRole: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Primary Skill">
                  <input style={commonInputStyle} value={form.primarySkill} onChange={e => setForm({...form, primarySkill: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Sopra Handle">
                   <div style={{ position: 'relative' }}>
                    <input 
                      style={{...commonInputStyle, paddingRight: '130px'}} 
                      placeholder="prefix" 
                      value={form.sopraPrefix} 
                      onChange={e => setForm({...form, sopraPrefix: e.target.value})} 
                    />
                    <span style={{ position: 'absolute', right: '15px', top: '10px', color: '#94a3b8', fontSize: '11px', fontWeight: 800 }}>@soprasteria.com</span>
                  </div>
                </InputWrapper>
              </Box>

              <Divider />

              {/* SECTION 4: DATES */}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
                <InputWrapper label="Onboarding">
                  <input type="date" style={commonInputStyle} value={form.onboardingDate} onChange={e => setForm({...form, onboardingDate: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Sopra Join Date">
                  <input type="date" style={commonInputStyle} value={form.sopraJoiningDate} onChange={e => setForm({...form, sopraJoiningDate: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Airbus Join Date">
                  <input type="date" style={commonInputStyle} value={form.airbusJoiningDate} onChange={e => setForm({...form, airbusJoiningDate: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Last Working Day">
                  <input type="date" style={commonInputStyle} value={form.lastWorkingDate} onChange={e => setForm({...form, lastWorkingDate: e.target.value})} />
                </InputWrapper>
              </Box>

              <button 
                onClick={handleAdd} 
                disabled={loading}
                style={{
                  width: '100%', padding: '16px', backgroundColor: '#0f172a', color: '#fff',
                  borderRadius: '12px', border: 'none', fontWeight: 800, fontSize: '16px', cursor: 'pointer',
                  opacity: loading ? 0.7 : 1, transition: '0.3s',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              >
                {loading ? 'Creating Identity...' : 'Create Identity'}
              </button>
            </Stack>
          </Box>
        </FormContainer>
      </Collapse>
    </Box>
  );
};

export default AddUserForm;