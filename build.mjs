import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
const dir='game';
const read=name=>readFileSync(dir+'/'+name,'utf8');
const uri=(name,type)=>'data:'+type+';base64,'+readFileSync(dir+'/'+name).toString('base64');
const css=(read('table.css')+'\n'+read('interface.css')).replaceAll('neon.webp',uri('neon.webp','image/webp')).replaceAll('royal.webp',uri('royal.webp','image/webp')).replaceAll('seasons.webp',uri('seasons.webp','image/webp')).replaceAll('mountain.webp',uri('mountain.webp','image/webp')).replaceAll('friends.webp',uri('friends.webp','image/webp')).replaceAll('serif.woff',uri('serif.woff','font/woff'));
const logic=['mahjong.js','art.js','score.js','sound.js','effects.js','study.js','review.js','studio.js','coaching.js','rivals.js','seats.js','table.js'].map(f=>'<script>\n'+read(f)+'\n</script>').join('\n');
const html=read('index.html').replace('<link rel="stylesheet" href="interface.css">','').replace(/<link rel="preload".*\n/g,'').replace(/<script defer.*\n/g,'')
 .replace('<link rel="stylesheet" href="table.css">',()=>'<style>'+css+'</style>')
 .replace('</body>',()=>logic+'\n</body>').replace('</html>',()=>'<!--\n'+read('font-license.txt').replaceAll('--','—')+'-->\n</html>');
if(/<script [^>]*src=|<link rel="(preload|stylesheet)"/.test(html)||/url\((?!data:)/.test(css))throw new Error('Resource not embedded');
if(process.argv[2])writeFileSync(process.argv[2],html);
mkdirSync('dist/server',{recursive:true});
if(existsSync('.openai/hosting.json')){
  mkdirSync('dist/.openai',{recursive:true});
  copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
}
writeFileSync('dist/server/index.js',read('mahjong.js').split('if(typeof module')[0]+read('rivals.js').split('if(typeof module')[0]+'\nconst page='+JSON.stringify(html)+';\n'+readFileSync('rooms.mjs','utf8'));
console.log(html.length+' characters in standalone edition');
