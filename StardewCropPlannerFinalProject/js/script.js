
// Check the user's login status
fetch("/session-info")
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {

        const userStatus = document.getElementById("userStatus");

        if (!userStatus) {
            return;
        }

        if (data.loggedIn) {

            userStatus.innerHTML =
                "Welcome, " + data.username +
                " | <a href='/logout'>Logout</a>";

        } else {

            userStatus.innerHTML =
                "<a href='/login.html'>Login</a> | " +
                "<a href='/register.html'>Register</a>";

        }

    })
    .catch(function(error) {
        console.log("Error checking login status:", error);
    });