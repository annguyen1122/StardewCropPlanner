
fetch("/api/crops")
    .then(function(response) {
        return response.json();
    })
    .then(function(crops) {

        const cropList = document.getElementById("cropList");

        if (crops.length === 0) {
            cropList.innerHTML = "<p>You haven't planned any crops yet.</p>";
            return;
        }

        let html = "<table border='1' cellpadding='10'>";
        html += "<tr>";
        html += "<th>Crop</th>";
        html += "<th>Season</th>";
        html += "<th>Quantity</th>";
        html += "<th>Location</th>";
        html += "<th>Notes</th>";
        html += "</tr>";

        crops.forEach(function(crop) {
            html += "<tr>";
            html += "<td>" + crop.crop_name + "</td>";
            html += "<td>" + crop.season + "</td>";
            html += "<td>" + crop.quantity + "</td>";
            html += "<td>" + (crop.location || "") + "</td>";
            html += "<td>" + (crop.notes || "") + "</td>";
            html += "</tr>";
        });

        html += "</table>";

        cropList.innerHTML = html;

    })
    .catch(function(error) {
        console.log("Error loading crops:", error);
        document.getElementById("cropList").innerHTML =
            "Unable to load crops.";
    });
