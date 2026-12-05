(function () {
    'use strict';

    var timeElement = document.getElementById('time');
    var colourElement = document.getElementById('colour');

    // Pad a number to two digits with a leading zero.
    function pad(value) {
        return (value < 10 ? '0' : '') + value;
    }

    // Show the current 24-hour time and use its digits as the background colour.
    function tick() {
        var now = new Date();
        var hours = pad(now.getHours());
        var minutes = pad(now.getMinutes());
        var seconds = pad(now.getSeconds());
        var colour = '#' + hours + minutes + seconds;

        timeElement.textContent = hours + ':' + minutes + ':' + seconds;
        timeElement.setAttribute('datetime', hours + ':' + minutes + ':' + seconds);
        colourElement.textContent = 'Background colour ' + colour;
        document.documentElement.style.backgroundColor = colour;
    }

    tick();

    // Align updates to the start of each second so the display never lags.
    setTimeout(function () {
        tick();
        setInterval(tick, 1000);
    }, 1000 - (Date.now() % 1000));
}());
