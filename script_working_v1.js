const canvas = document.getElementById('pathCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 1280;
canvas.height = 720;

robot = { x: 50, y: 50, radius: 10, color: 'blue' };
goal = { x: 400, y: 300, radius: 10, color: 'green' };
obstacles = [
    { x: 200, y: 150, radius: 30, color: 'red' },
    { x: 300, y: 250, radius: 10, color: 'orange' }
];

let path = [];

function log(message) {
    const logDiv = document.getElementById('logs');
    if (logDiv) {
        const p = document.createElement('p');
        p.textContent = message;
        logDiv.insertBefore(p, logDiv.firstChild); 
    }
}

function striaghtLinePathStrat(){
    // Simple straight-line path for demonstration
    path = [];
    let steps = 100;
    for (let i = 0; i <= steps; i++) {
        let t = i / steps;
        let x = robot.x + t * (goal.x - robot.x);
        let y = robot.y + t * (goal.y - robot.y);
        path.push({ x, y });
    }
}

function basicPathStrat() {
    path = [];
    let steps = 100;
    for (let i = 0; i <= steps; i++) {
        let t = i / steps;
        let x = robot.x + t * (goal.x - robot.x);
        let y = robot.y + t * (goal.y - robot.y);
        path.push({ x, y });
        if(pathIntersectsObstacles()){
            intersectedObstacles = getIntersectedObstacles();
            path.pop();

            path.push({ x: detourX, y: detourY });
        }
    }
    path.push({ x: goal.x, y: goal.y });
}

function calculatePath() {
    // Use the new obstacle avoidance strategy
    obstacleAvoidancePathStrategy();
}

function drawPath() {
    ctx.strokeStyle = 'purple';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < path.length; i++) {
        if (i === 0) {
            ctx.moveTo(path[i].x, path[i].y);
        } else {
            ctx.lineTo(path[i].x, path[i].y);
        }
    }
    ctx.stroke();
}

function drawCircle(circle, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
    ctx.fill();
}

function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'lightgrey';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function update() {
    clearCanvas();
    drawCircle(robot, robot.color);
    drawCircle(goal, goal.color);
    calculatePath();
    drawPath();
    obstacles.forEach(obstacle => drawCircle(obstacle, obstacle.color));
    requestAnimationFrame(update);
}

update();

canvas.addEventListener('mousemove', (e) => {
    obstacles[0].x = e.clientX;
    obstacles[0].y = e.clientY;
});

function checkIntersection(p1, p2, circle) {
    let dx = p2.x - p1.x;
    let dy = p2.y - p1.y;
    let fx = p1.x - circle.x;
    let fy = p1.y - circle.y;
    let a = dx * dx + dy * dy;
    let b = 2 * (fx * dx + fy * dy);
    let c = (fx * fx + fy * fy) - circle.radius * circle.radius;
    let discriminant = b * b - 4 * a * c;
    if (discriminant >= 0) {
        discriminant = Math.sqrt(discriminant);
        let t1 = (-b - discriminant) / (2 * a);
        let t2 = (-b + discriminant) / (2 * a);
        if ((t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1)) {
            return true;
        }
    }
    return false;
}

function pathIntersectsObstacles() {
    for (let i = 0; i < path.length - 1; i++) {
        for (let obstacle of obstacles) {
            if (checkIntersection(path[i], path[i + 1], obstacle)) {
                return true;
            }
        }
    }
    return false;
}

// Example usage of pathIntersectsObstacles
setInterval(() => {
    if (pathIntersectsObstacles()) {
        log('Path intersects an obstacle!');
        log('Intersected Obstacles: ' + JSON.stringify(getIntersectedObstacles()));
    } else {
        log('Path is clear.');
    }
}, 500);

function getIntersectedObstacles() {
    let intersected = [];

    for (let i = 0; i < path.length - 1; i++) {
        for (let obstacle of obstacles) {
            if (checkIntersection(path[i], path[i + 1], obstacle)) {
                intersected.push(obstacle);
            }
        }
    }
    return intersected;
}

function isDirectPathClear(start, end) {
    // Check if direct line from start to end intersects any obstacles
    for (let obstacle of obstacles) {
        if (checkIntersection(start, end, obstacle)) {
            return false;
        }
    }
    return true;
}

function getObstaclesBlockingPath(start, end) {
    // Get all obstacles that block a direct path from start to end
    let blockingObstacles = [];
    for (let obstacle of obstacles) {
        if (checkIntersection(start, end, obstacle)) {
            blockingObstacles.push(obstacle);
        }
    }
    return blockingObstacles;
}

function getIntersectionPoint(start, end, obstacle) {
    // Get the closest intersection point on the line from start to end with the obstacle
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    let fx = start.x - obstacle.x;
    let fy = start.y - obstacle.y;
    
    let a = dx * dx + dy * dy;
    let b = 2 * (fx * dx + fy * dy);
    let c = (fx * fx + fy * fy) - obstacle.radius * obstacle.radius;
    
    let discriminant = b * b - 4 * a * c;
    if (discriminant >= 0) {
        discriminant = Math.sqrt(discriminant);
        let t1 = (-b - discriminant) / (2 * a);
        let t2 = (-b + discriminant) / (2 * a);
        
        // Use the first valid intersection point
        let t = (t1 >= 0 && t1 <= 1) ? t1 : t2;
        if (t >= 0 && t <= 1) {
            return {
                x: start.x + t * dx,
                y: start.y + t * dy
            };
        }
    }
    return null;
}

function generateWaypointAroundObstacle(start, obstacle, goal, detourAngle = Math.PI / 4, stepSize = 50) {
    // Calculate direction from obstacle to start point
    let obstacleToStart = {
        x: start.x - obstacle.x,
        y: start.y - obstacle.y
    };
    
    // Normalize the direction
    let length = Math.sqrt(obstacleToStart.x * obstacleToStart.x + obstacleToStart.y * obstacleToStart.y);
    if (length === 0) return null;
    
    obstacleToStart.x /= length;
    obstacleToStart.y /= length;
    
    // Calculate perpendicular directions for detour
    let perpendicular1 = {
        x: -obstacleToStart.y,
        y: obstacleToStart.x
    };
    
    let perpendicular2 = {
        x: obstacleToStart.y,
        y: -obstacleToStart.x
    };
    
    // Try both perpendicular directions and choose the one that gets us closer to goal
    let waypoint1 = {
        x: obstacle.x + (obstacle.radius + stepSize) * Math.cos(Math.atan2(perpendicular1.y, perpendicular1.x)),
        y: obstacle.y + (obstacle.radius + stepSize) * Math.sin(Math.atan2(perpendicular1.y, perpendicular1.x))
    };
    
    let waypoint2 = {
        x: obstacle.x + (obstacle.radius + stepSize) * Math.cos(Math.atan2(perpendicular2.y, perpendicular2.x)),
        y: obstacle.y + (obstacle.radius + stepSize) * Math.sin(Math.atan2(perpendicular2.y, perpendicular2.x))
    };
    
    // Choose waypoint that's closer to goal
    let dist1 = Math.sqrt((waypoint1.x - goal.x) ** 2 + (waypoint1.y - goal.y) ** 2);
    let dist2 = Math.sqrt((waypoint2.x - goal.x) ** 2 + (waypoint2.y - goal.y) ** 2);
    
    return dist1 < dist2 ? waypoint1 : waypoint2;
}

function obstacleAvoidancePathStrategy() {
    // Configuration parameters
    const MAX_ITERATIONS = 10;
    const DETOUR_STEP_SIZE = 40;
    const SAFETY_MARGIN = 5;
    
    path = [];
    let currentStart = { x: robot.x, y: robot.y };
    let finalGoal = { x: goal.x, y: goal.y };
    
    path.push(currentStart);
    
    let iterations = 0;
    while (iterations < MAX_ITERATIONS) {
        // Test if we can go directly to the goal
        if (isDirectPathClear(currentStart, finalGoal)) {
            path.push(finalGoal);
            log('Direct path to goal found!');
            break;
        }
        
        // Get obstacles blocking the direct path
        let blockingObstacles = getObstaclesBlockingPath(currentStart, finalGoal);
        if (blockingObstacles.length === 0) {
            path.push(finalGoal);
            break;
        }
        
        log(`Iteration ${iterations + 1}: Found ${blockingObstacles.length} blocking obstacles`);
        
        // Find the closest blocking obstacle
        let closestObstacle = blockingObstacles[0];
        let minDistance = Math.sqrt((closestObstacle.x - currentStart.x) ** 2 + 
                                  (closestObstacle.y - currentStart.y) ** 2);
        
        for (let obstacle of blockingObstacles) {
            let distance = Math.sqrt((obstacle.x - currentStart.x) ** 2 + 
                                   (obstacle.y - currentStart.y) ** 2);
            if (distance < minDistance) {
                minDistance = distance;
                closestObstacle = obstacle;
            }
        }
        
        // Generate waypoint around the closest obstacle
        let waypoint = generateWaypointAroundObstacle(currentStart, closestObstacle, finalGoal, Math.PI / 4, DETOUR_STEP_SIZE);
        
        if (!waypoint) {
            log('Could not generate waypoint, using fallback');
            // Fallback: move perpendicular to obstacle
            let angle = Math.random() * 2 * Math.PI;
            waypoint = {
                x: closestObstacle.x + (closestObstacle.radius + DETOUR_STEP_SIZE) * Math.cos(angle),
                y: closestObstacle.y + (closestObstacle.radius + DETOUR_STEP_SIZE) * Math.sin(angle)
            };
        }
        
        // Ensure waypoint is within canvas bounds
        waypoint.x = Math.max(10, Math.min(canvas.width - 10, waypoint.x));
        waypoint.y = Math.max(10, Math.min(canvas.height - 10, waypoint.y));
        
        // Check if path to waypoint is clear
        if (isDirectPathClear(currentStart, waypoint)) {
            path.push(waypoint);
            currentStart = waypoint;
            log(`Added waypoint at (${Math.round(waypoint.x)}, ${Math.round(waypoint.y)})`);
        } else {
            // If waypoint is still blocked, try a different angle
            let alternativeAngle = Math.PI / 2;
            waypoint = {
                x: closestObstacle.x + (closestObstacle.radius + DETOUR_STEP_SIZE) * Math.cos(alternativeAngle),
                y: closestObstacle.y + (closestObstacle.radius + DETOUR_STEP_SIZE) * Math.sin(alternativeAngle)
            };
            
            waypoint.x = Math.max(10, Math.min(canvas.width - 10, waypoint.x));
            waypoint.y = Math.max(10, Math.min(canvas.height - 10, waypoint.y));
            
            if (isDirectPathClear(currentStart, waypoint)) {
                path.push(waypoint);
                currentStart = waypoint;
                log(`Added alternative waypoint at (${Math.round(waypoint.x)}, ${Math.round(waypoint.y)})`);
            } else {
                log('Could not find clear path to waypoint, increasing step size');
                // Increase step size for next attempt
                waypoint = {
                    x: closestObstacle.x + (closestObstacle.radius + DETOUR_STEP_SIZE * 2) * Math.cos(alternativeAngle),
                    y: closestObstacle.y + (closestObstacle.radius + DETOUR_STEP_SIZE * 2) * Math.sin(alternativeAngle)
                };
                waypoint.x = Math.max(10, Math.min(canvas.width - 10, waypoint.x));
                waypoint.y = Math.max(10, Math.min(canvas.height - 10, waypoint.y));
                path.push(waypoint);
                currentStart = waypoint;
            }
        }
        
        iterations++;
        
        // Safety check to prevent infinite loops
        if (iterations >= MAX_ITERATIONS) {
            log('Maximum iterations reached, using current path');
            path.push(finalGoal);
            break;
        }
    }
}
