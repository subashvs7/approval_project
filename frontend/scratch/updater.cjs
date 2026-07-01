const fs = require('fs');
const path = require('path');

const dirs = ['src/pages/masters', 'src/pages/requests'];

dirs.forEach(dir => {
  const fullPath = path.join('c:/laragon/www/approvel_project/frontend', dir);
  const files = fs.readdirSync(fullPath).filter(f => f.endsWith('.jsx'));
  
  files.forEach(f => {
    const filePath = path.join(fullPath, f);
    let content = fs.readFileSync(filePath, 'utf8');
    
    let changed = false;
    const funcMatch = content.match(/export default function ([A-Za-z0-9_]+)\(\) \{/);
    if (funcMatch) {
      content = content.replace(funcMatch[0], `export default function ${funcMatch[1]}({ isEmbedded = false }) {`);
      changed = true;
    }
    
    if (content.match(/<ResourceListPage\b/) && !content.match(/isEmbedded=\{isEmbedded\}/)) {
      content = content.replace(/<ResourceListPage\b/, '<ResourceListPage\n      isEmbedded={isEmbedded}');
      changed = true;
    }
    
    if (changed) {
      fs.writeFileSync(filePath, content);
      console.log('Updated ' + f);
    }
  });
});
