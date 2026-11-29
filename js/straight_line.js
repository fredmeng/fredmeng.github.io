function drawLinesSequentially(coords, delay = 2000) {
  if (!Array.isArray(coords) || coords.length === 0) return;

  let index = 0;
  let bubble = null;
  let totalDistance = 0; // Variable to accumulate total

  function drawNextSegment() {
    if (index < coords.length - 1) {
      const start = { lat: coords[index][0], lng: coords[index][1] };
      const end = { lat: coords[index + 1][0], lng: coords[index + 1][1] };
      const locationName = coords[index + 1][2];

      // Calculate distance for this segment
      const segmentDist = calculateDistance(
        coords[index][0], coords[index][1],
        coords[index + 1][0], coords[index + 1][1]
      );
      totalDistance += segmentDist;

      const lineString = new H.geo.LineString();
      lineString.pushPoint(start);
      lineString.pushPoint(end);

      const polyline = new H.map.Polyline(lineString, {
        style: { lineWidth: 4, strokeColor: 'rgba(0, 128, 255, 0.7)' }
      });
      map.addObject(polyline);
      map.setCenter(end, true);

      // Check if this is the last segment
      const isLast = (index === coords.length - 2);

      if (isLast) {
        // --- FINAL BUBBLE (Persistent) ---
        if (bubble) {
          ui.removeBubble(bubble);
          bubble = null;
        }
        const finalBubble = new H.ui.InfoBubble(end, {
          content: `<div style="font-weight:bold; font-size:14px; color: #007bff;">Total Distance: ${totalDistance.toFixed(1)} km</div>`,
          offset: { x: 0, y: -25 }
        });
        ui.addBubble(finalBubble);
      } else {
        // --- INTERMEDIATE BUBBLE (Transient) ---
        if (bubble) ui.removeBubble(bubble);
        if (locationName) {
          bubble = new H.ui.InfoBubble(end, {
            content: `<div style="font-weight:bold; font-size:14px;">${locationName}</div>
                      <div style="font-size:12px; color:#555;">${segmentDist.toFixed(1)} km</div>`,
            offset: { x: 0, y: -25 }
          });
          ui.addBubble(bubble);
        }
      }

      index++;
      setTimeout(drawNextSegment, delay);
    }
  }

  // Initial marker bubble
  if (coords[0][2]) {
    bubble = new H.ui.InfoBubble({ lat: coords[0][0], lng: coords[0][1] }, {
      content: `<div style="font-weight:bold; font-size:14px;">${coords[0][2]}</div>`,
      offset: { x: 0, y: -25 }
    });
    ui.addBubble(bubble);
  }

  drawNextSegment();
}

function addMarkersAndSetViewBounds() {
  var group = new H.map.Group();
  var pngIcon = new H.map.Icon("https://latitude900.com/shared/pin.png",{size:{w:20,h:20}});

  // add markers to the group
  coords.forEach((el)=> {
    group.addObjects([new H.map.Marker({lat:el[0],lng:el[1]},{icon:pngIcon})]);
  })
  map.addObject(group);

  // Smoothly move to the new point without changing the zoom level automatically
  map.getViewModel().setLookAtData({
    bounds: group.getBoundingBox()
  }, true);
}


function addMarkerToGroup(group, coordinate, html) {
  var pngIcon = new H.map.Icon("https://latitude900.com/shared/pin.png",{size:{w:20,h:20}});
  var marker = new H.map.Marker(coordinate,{icon:pngIcon});
  // add custom data to the marker
  marker.setData(html);
  group.addObject(marker);
}

function addInfoBubble(map) {
  var group = new H.map.Group();

  map.addObject(group);

  // add 'tap' event listener, that opens info bubble, to the group
  group.addEventListener('tap', function (evt) {
    // event target is the marker itself, group is a parent event target
    // for all objects that it contains
    var bubble = new H.ui.InfoBubble(evt.target.getGeometry(), {
      // read custom data
      content: evt.target.getData()
    });
    ui.getBubbles().forEach(bubble => ui.removeBubble(bubble));
    // show info bubble
    ui.addBubble(bubble);
  }, false);

  coords.forEach((el)=> {
    addMarkerToGroup(group, {lat:el[0],lng:el[1]},el[2]);
  })

}

function addPolylineAndSetViewBounds(){
  var lineString = new H.geo.LineString();

  coords.forEach((el)=> {
    lineString.pushPoint({lat:el[0],lng:el[1]});
  })

  map.addObject(new H.map.Polyline(
    lineString, { style: { lineWidth: 4 }}
  ));
  
  // get geo bounding box for the group and set it to the map
  map.getViewModel().setLookAtData({
    bounds: lineString.getBoundingBox()
  });
}

function addPolylineToMap(){
  var lineString = new H.geo.LineString();

  coords.forEach((el)=> {
    lineString.pushPoint({lat:el[0],lng:el[1]});
  })

  map.addObject(new H.map.Polyline(
    lineString, { style: { lineWidth: 4 }}
  ));
}

// Initialize communication with the platform
var platform = new H.service.Platform({
  apikey: window.apikey
});
var defaultLayers = platform.createDefaultLayers();

var nightLayer =
  (defaultLayers.vector &&
    defaultLayers.vector.normal &&
    (defaultLayers.vector.normal.mapnight || defaultLayers.vector.normal.map)) ||
  (defaultLayers.raster && defaultLayers.raster.normal && defaultLayers.raster.normal.map);


//Initialize a map
var map = new H.Map(
  document.getElementById('map'),
  nightLayer,
  {
    center: { lat: -27.1116044, lng: 134.733873 },
    zoom: 3,
    pixelRatio: window.devicePixelRatio || 1
  }
);

// add a resize listener to make sure that the map occupies the whole container
window.addEventListener('resize', () => map.getViewPort().resize());

// Make the map interactive
// MapEvents enables the event system
// Behavior implements default interactions for pan/zoom (also on mobile touch environments)
var behavior = new H.mapevents.Behavior(new H.mapevents.MapEvents(map));
//behavior.disable(H.mapevents.Behavior.WHEELZOOM);
//behavior.disable(H.mapevents.Behavior.PINCH_ZOOM);
//behavior.disable(H.mapevents.Behavior.DBL_TAP_ZOOM);
//behavior.disable(H.mapevents.Behavior.DRAGGING);

// Create the default UI components
var ui = H.ui.UI.createDefault(map, defaultLayers);

document.getElementById("start-btn").addEventListener("click", () => {
  // Start background music
  const music = document.getElementById("bg-music");
  music.volume = 0.3;
  music.play().then(() => {
    console.log("Music started");
  }).catch((err) => {
    console.error("Playback failed:", err);
  });

  // Hide the Start button
  document.getElementById("start-btn").style.display = "none";

  // Start drawing lines
  drawLinesSequentially(coords);
});

function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (R * c); // Return raw number for summing
}