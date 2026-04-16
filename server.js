const express = require('express');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(cookieParser());
app.use(express.static('public'));
// ---------- FAUSSE BASE DE DONNÉES (mémoire) ----------
const users = [
 { id: 1, username: 'admin', password: 'admin123',
 role: 'admin', email: 'admin@lab.com' },
 { id: 2, username: 'alice', password: 'alice123',
 role: 'user', email: 'alice@lab.com' }
];
let comments = [
 { id: 1, author: 'admin',
 content: 'Bienvenue sur le lab vulnérable !' }
];
let sessions = {};
// ---------- ROUTES VULNÉRABLES ----------
// 1. SQL injection (simulée)
app.post('/login', (req, res) => {
 const { username, password } = req.body;
 const sql = `SELECT * FROM users WHERE username =
 '${username}' AND password = '${password}'`;
 console.log('[SQL]', sql);

 const user = users.find(u => u.username === username
 && u.password === password);
 if (user) {
 const token = Math.random().toString(36);
 sessions[token] = username;
 res.cookie('session', token);
 res.send(`<h3>Bienvenue ${username}</h3>
 <a href="/">Accueil</a>`);
 } else {
 res.send(`<h3>Échec connexion</h3>
 <a href="/login.html">Réessayer</a>`);
 }
});
// 2. XSS réfléchie (search)
app.get('/search', (req, res) => {
 const q = req.query.q || '';
 res.send(`
 <h2>Résultats pour : ${q}</h2>
 <p>Produits trouvés : 0</p>
 <a href="/search.html">Nouvelle recherche</a>
 <br><a href="/">Accueil</a>
 `);
});
// 3. XSS stockée (commentaires)
app.post('/comment', (req, res) => {
 const { author, content } = req.body;
 comments.push({ id: comments.length + 1, author, content });
 res.redirect('/comment.html');
});
app.get('/comments', (req, res) => {
 let html = '<h2>Livre d\'or</h2><ul>';
 comments.forEach(c => {
 html += `<li><b>${c.author}</b> : ${c.content}</li>`;
 });
 html += `</ul><a href="/comment.html">Ajouter un
 commentaire</a><br><a href="/">Accueil</a>`;
 res.send(html);
});
// 4. CSRF (virement bancaire fictif)
app.get('/transfer', (req, res) => {
 const { to, amount } = req.query;
 const sessionToken = req.cookies.session;
 const username = sessions[sessionToken];

 if (!username) {
 return res.send(`<h3>Non authentifié</h3>
 <a href="/login.html">Connexion</a>`);
 }

 res.send(`
 <h3>Virement effectué de ${amount}€ vers ${to}</h3>
 <p>Par : ${username}</p>
 <a href="/transfer.html">Nouveau virement</a>
 <br><a href="/">Accueil</a>
 `);
});
// 5. Route pour voler les cookies (simulation attaquant)
app.get('/steal', (req, res) => {
 const stolen = req.query.cookie;
 console.log('[!] COOKIE VOLÉ :', stolen);
 res.send(`Cookie reçu par l'attaquant
 (vérifie la console serveur)`);
});
app.listen(3000, () => {
 console.log('Serveur vulnérable sur http://localhost:3000');
});