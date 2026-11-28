import { CANVAS_WIDTH } from '../constant/CanvasSize'

const INITIAL_DOT_COUNT = 10
const FIRST_SIZE = 15
const LAST_SIZE = 5

export default class DotLineManager {
    private static trajectoryLineGraphics: Phaser.GameObjects.Graphics
    private static normalLineGraphics: Phaser.GameObjects.Graphics
    private static trajectoryDrawable: boolean

    public static init(scene: Phaser.Scene): void {
        this.trajectoryLineGraphics = scene.add.graphics().setDepth(10000)
        this.normalLineGraphics = scene.add.graphics()
        this.trajectoryDrawable = true
    }

    public static drawLine(
        pointA: Phaser.Math.Vector2,
        pointB: Phaser.Math.Vector2,
        dotCount?: number
    ): void {
        this.normalLineGraphics.clear()

        const count = dotCount ? dotCount : INITIAL_DOT_COUNT
        for (let i = 0; i < count; i++) {
            const x = ((pointB.x - pointA.x) / count) * i + pointA.x
            const y = ((pointB.y - pointA.y) / count) * i + pointA.y

            this.normalLineGraphics.fillStyle(0xc9c4ba, 0.72)
            this.normalLineGraphics.setDepth(-4)
            this.normalLineGraphics.fillCircle(x, y, 3.5)
        }
    }

    public static drawTrajectoryLine(
        position: Phaser.Math.Vector2,
        velocity: Phaser.Math.Vector2,
        gravity: number,
        alpha: number
    ): void {
        this.trajectoryLineGraphics.clear()

        if (!this.trajectoryDrawable) return

        for (let i = 0; i <= INITIAL_DOT_COUNT; i++) {
            const t = i / 20
            let x = position.x + velocity.x * t
            const y = position.y + velocity.y * t + (gravity * t * t) / 2
            if (x < 0) x = -x
            else if (x > CANVAS_WIDTH) x = CANVAS_WIDTH - (x - CANVAS_WIDTH)

            this.trajectoryLineGraphics.fillStyle(0xf07836, alpha * 0.82)
            // The guide stays above the hoop and ball, with dots tapering into the distance.
            this.trajectoryLineGraphics.setDepth(10000)
            this.trajectoryLineGraphics.fillCircle(x, y, Math.max(2.2, 6 - i * 0.32))
        }
    }

    public static clearTrajectoryLine(): void {
        this.trajectoryLineGraphics.clear()
    }

    public static clearNormalLine(): void {
        this.normalLineGraphics.clear()
    }
}
