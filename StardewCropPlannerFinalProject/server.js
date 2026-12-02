//import mysql and express and express session from the modules
const express = require("express");
const mysql = require("mysql2");
const session = require("express-session");
const crypt = require("crypto");
const path = require("path");

const app = express();

// use express session to allow the website to remember the user.
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: "cropplanner-secret-key", //temporary key, TODO: make sure to replace this later
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true
    }
}));

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 4000),

    ssl: {
        minVersion: "TLSv1.2"
    },

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// //feedback if the mysql connection is succcessful or not
// db.connect(function(err) {
//     if (err) {
//         console.log("Database connection failed:", err);
//         return;
//     }
//     console.log("Connected to MySQL database!");
// });

// check if a user is logged in
function requireLogin(req, res, next) {

    if (req.session.user) {
        next();
    } else {
        res.redirect("/login.html");
    }
}
// protected planner page to make sure the user's logged in before sending stuff
app.get("/planner.html", requireLogin, function(req, res) {
    res.sendFile(path.join(__dirname, "pages", "planner.html"));
});

// protected crop management page, same as above but for different page
app.get("/manage.html", requireLogin, function(req, res) {
    res.sendFile(path.join(__dirname, "pages", "manage.html"));
});

app.get("/addcrop.html", requireLogin, function(req, res) {
    res.sendFile(path.join(__dirname, "pages", "addcrop.html"));
});


// the READ part of CRUD
//for the crops read data stuff
// get the crops belonging to the logged-in user
app.get("/api/crops", requireLogin, function(req, res) {

    const userId = req.session.user.id;

    const sql = "SELECT * FROM planned_crops WHERE user_id = ?";

    db.query(sql, [userId], function(err, results) {

        if (err) {
            console.log("Error retrieving crops:", err);
            return res.status(500).json({ error: "Database error" });
        }

        res.json(results);
    });
});

// the CREATE part of CRUD
// add a crop to the user's planner
app.post("/add-crop", requireLogin, function(req, res) {

    const cropName = req.body.crop_name;
    const season = req.body.season;
    const quantity = req.body.quantity;
    const seasonDay = req.body.season_day;
    const notes = req.body.notes;

    const userId = req.session.user.id;

    const sql = `
        INSERT INTO planned_crops
        (user_id, crop_name, season, quantity, notes, season_day)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [userId, cropName, season, quantity, notes, seasonDay],
        function(err, result) {

            if (err) {
                console.log("Error adding crop:", err);
                return res.send("Error adding crop to planner.");
            }

            console.log("Crop added successfully!");

            res.redirect("/planner.html");
        }
    );

});

// the UPDATE part of CRUD
// Update an existing crop
app.post("/update-crop", requireLogin, function(req, res) {

    const cropId = req.body.crop_id;
    const cropName = req.body.crop_name;
    const season = req.body.season;
    const quantity = req.body.quantity;
    const notes = req.body.notes;
    const seasonDay = req.body.season_day;

    const userId = req.session.user.id;

    const sql = `
        UPDATE planned_crops
        SET crop_name = ?,
            season = ?,
            quantity = ?,
            notes = ?,
            season_day = ?
        WHERE id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [cropName, season, quantity, notes, seasonDay, cropId, userId],
        function(err, result) {

            if (err) {
                console.log("Error updating crop:", err);
                return res.send("Error updating crop.");
            }

            if (result.affectedRows === 0) {
                return res.status(404).send("Crop not found.");
            }

            console.log("Crop updated successfully!");
            res.redirect("/manage.html");
        }
    );
});
//the DELETE part of CRUD

// Delete a crop
app.post("/delete-crop", requireLogin, function(req, res) {

    const cropId = req.body.crop_id;
    const userId = req.session.user.id;

    const sql = `
        DELETE FROM planned_crops
        WHERE id = ? AND user_id = ?
    `;

    db.query(sql, [cropId, userId], function(err, result) {

        if (err) {
            console.log("Error deleting crop:", err);
            return res.send("Error deleting crop.");
        }

        res.redirect("/manage.html");
    });

});


app.use('/css', express.static('css'));
app.use('/js', express.static('js'));
app.use(express.static("pages"));

// app.listen(3000, () => {
//     console.log("Server running at http://localhost:3000");
// });

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", function() {
    console.log(`Server running on port ${PORT}`);
});


//CL CL
// register a new user stuff
app.post("/register", function(req, res) {

    const username = req.body.username;
    const email = req.body.email;
    const password = req.body.password;

    if (!username || !email || !password) {
        //return res.status(400).send("All fields are required.");
        return res.redirect("/register.html?error=missing");
    }

    // generate a random salt and hash the password
    const salt = crypt.randomBytes(16).toString("hex");

    crypt.scrypt(password, salt, 64, function(err, derivedKey) {

        if (err) {
            console.log("Password hashing error:", err);
            // return res.status(500).send("Error creating account.");
            return res.redirect("/register.html?error=server");
        }

        const hashedPassword = `${salt}:${derivedKey.toString("hex")}`;

        // put the user into the database
        const sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";

        db.query(sql, [username, email, hashedPassword], function(err, result) {

            if (err) {
                console.log("Registration error:", err);
                // return res.status(400).send("Registration failed. Username or email may already exist.");
                return res.redirect("/register.html?error=taken");
            }

            console.log("User registered successfully!");

            res.redirect("/login.html");
        });

    });

});


// for login

// Login an existing user
app.post("/login", function(req, res) {

    const username = req.body.username;
    const password = req.body.password;

    if (!username || !password) {
        return res.redirect("/login.html?error=missing");
    }
    const sql = "SELECT * FROM users WHERE username = ?";

    db.query(sql, [username], function(err, results) {

        if (err) {
            console.log("Login database error:", err);
            return res.redirect("/login.html?error=server");
        }


        if (results.length === 0) {
            return res.redirect("/login.html?error=invalid");
        }

        const user = results[0];
        const [salt, storedHash] = user.password.split(":");

        crypt.scrypt(password, salt, 64, function(err, derivedKey) {

            if (err) {
                console.log("Password comparison error:", err);
                return res.redirect("/login.html?error=server");
            }

            const match = crypt.timingSafeEqual(
                Buffer.from(storedHash, "hex"),
                derivedKey
            );

            if (!match) {
                return res.redirect("/login.html?error=invalid");
            }

            // Save the user in the session
            req.session.user = {
                id: user.id,
                username: user.username
            };

            console.log("Login successful:", user.username);

            res.redirect("/");
        });

    });

});

// CURRENT SESSION STUFF
// Check whether the user is logged in
app.get("/session-info", function(req, res) {

    if (req.session.user) {
        res.json({
            loggedIn: true,
            username: req.session.user.username
        });
    } else {
        res.json({
            loggedIn: false
        });
    }

});


// Logout the user
app.get("/logout", function(req, res) {

    req.session.destroy(function(err) {

        if (err) {
            console.log("Logout error:", err);
            return res.send("Error logging out.");
        }

        res.redirect("/");

    });

});