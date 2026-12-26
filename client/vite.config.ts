import {defineConfig} from 'vite';
const target=process.env.DAILY_API_TARGET||'http://127.0.0.1:3001';
const proxy={'/api':{target,changeOrigin:false,rewrite:(path:string)=>path.replace(/^\/api(?=\/|$|\?)/,'/api/daily')}};
export default defineConfig({server:{port:5174,strictPort:true,proxy},preview:{port:4174,strictPort:true,proxy}});
