import Matter from 'matter-js';

export class PhysicsEngine {
    public engine: Matter.Engine;
    public runner: Matter.Runner;
    public render: Matter.Render;
    private items: Map<string, Matter.Body> = new Map();
    private width: number;
    private height: number;

    constructor(container: HTMLElement, width: number, height: number) {
        this.width = width;
        this.height = height;

        // Create engine
        this.engine = Matter.Engine.create();

        // We don't really need the default renderer since we are syncing DOM, 
        // but creating one can be useful for debugging or just initializing the world bounds.
        // Actually, for headless/DOM-sync, we just need the Engine and Runner.
        // However, setting up a transparent renderer helps if we want to debug wireframes.
        // For now, we will run HEADLESS but we need a container for bounds? No, Engine is pure logic.

        this.runner = Matter.Runner.create();
    }

    public start() {
        Matter.Runner.run(this.runner, this.engine);
    }

    public stop() {
        Matter.Runner.stop(this.runner);
        Matter.Engine.clear(this.engine);
        this.items.clear();
    }

    public addBoundaries(width: number, height: number) {
        const wallOptions = { isStatic: true, render: { visible: false } };
        const ground = Matter.Bodies.rectangle(width / 2, height + 50, width, 100, wallOptions);
        const leftWall = Matter.Bodies.rectangle(-50, height / 2, 100, height, wallOptions);
        const rightWall = Matter.Bodies.rectangle(width + 50, height / 2, 100, height, wallOptions);

        // Add a "ceiling" to prevent flying off too high, though gravity usually prevents this.
        // Maybe optional? Let's add it way up.
        // const ceiling = Matter.Bodies.rectangle(width / 2, -1000, width, 100, wallOptions);

        Matter.Composite.add(this.engine.world, [ground, leftWall, rightWall]);
    }

    public addItem(id: string, x: number, y: number, width: number, height: number) {
        if (this.items.has(id)) return;

        const body = Matter.Bodies.rectangle(x, y, width, height, {
            restitution: 0.6, // Bounciness
            friction: 0.1,
            frictionAir: 0.02,
            angle: (Math.random() - 0.5) * 0.5 // Random slight rotation
        });

        this.items.set(id, body);
        Matter.Composite.add(this.engine.world, body);
    }

    public getBody(id: string): Matter.Body | undefined {
        return this.items.get(id);
    }

    public updateDimensions(width: number, height: number) {
        this.width = width;
        this.height = height;
        // Ideally we would update boundaries here too.
        Matter.Composite.clear(this.engine.world, false, true); // keep bodies, remove static? No, removing everything is safer for reset.
        // For simple resizing, we might just want to recreate boundaries.
        // But for this MVP, we assume dimensions don't change drastically while active (or we restart).
    }
}
