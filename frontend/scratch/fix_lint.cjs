const fs = require('fs');

const fixFile = (path, fixer) => {
  if (fs.existsSync(path)) {
    let content = fs.readFileSync(path, 'utf8');
    const fixed = fixer(content);
    if (content !== fixed) {
      fs.writeFileSync(path, fixed);
      console.log('Fixed ' + path);
    }
  }
};

fixFile('c:/laragon/www/approvel_project/frontend/src/utils/validators.js', c => c.replace(/const code = yup[\s\S]*?\.string\(\)[\s\S]*?\.nullable\(\);\n?/, ''));
fixFile('c:/laragon/www/approvel_project/frontend/src/pages/masters/Workflows.jsx', c => c.replace(/import { useState, useEffect } from 'react';/, "import { useState } from 'react';"));
fixFile('c:/laragon/www/approvel_project/frontend/src/pages/masters/Departments.jsx', c => c.replace(/    setValue,\n/, ''));
fixFile('c:/laragon/www/approvel_project/frontend/src/pages/masters/Branches.jsx', c => c.replace(/    setValue,\n/, ''));
fixFile('c:/laragon/www/approvel_project/frontend/src/pages/masters/Designations.jsx', c => c.replace(/    setValue,\n/, ''));
fixFile('c:/laragon/www/approvel_project/frontend/src/pages/masters/Roles.jsx', c => c.replace(/next\.has\(id\) \? next\.delete\(id\) : next\.add\(id\);/g, 'if (next.has(id)) { next.delete(id); } else { next.add(id); }'));
fixFile('c:/laragon/www/approvel_project/frontend/src/hooks/useOptions.js', c => c.replace(/  \}, \[\]\);/, '  }, []);'));
