<<<<<<< HEAD
package dev.voxel;

import org.teavm.jso.JSBody;
import org.teavm.jso.JSExport;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class Game {
    private static final int CHUNK_SIZE = 16;
    private static final int LOAD_RADIUS = 2;
    private static final double STEP_HEIGHT = 1.0;
    private static final double PLAYER_RADIUS = 0.28;
    private static final double PLAYER_HEIGHT = 1.8;
    private static final double EYE_HEIGHT = 1.65;
    private static final byte AIR = 0;
    private static final byte GRASS = 1;
    private static final byte DIRT = 2;
    private static final byte STONE = 3;
    private static final byte WOOD = 4;
    private static final byte SAND = 5;
    private static final byte LEAVES = 6;
    private static final byte IRON_ORE = 7;
    private static final byte COPPER_ORE = 8;
    private static final byte COAL_ORE = 9;
    private static final byte CRAFTING_TABLE = 10;
    private static final byte PLANKS = 11;
    private static final byte COBBLESTONE = 12;
    private static final byte BRICKS = 13;
    private static final byte GLASS = 14;
    private static final byte GRAVEL = 15;
    private static final byte CRYSTAL = 16;
    private static final int MEDKIT_SLOT = 17;
    private static int worldWidth = 128;
    private static int worldHeight = 64;
    private static int worldDepth = 128;
    private static final Map<Integer, Chunk> chunks = new HashMap<>();
    private static final Map<Long, Byte> editedBlocks = new HashMap<>();
    private static final Map<Integer, Pickup> pickups = new HashMap<>();
    private static final Map<Integer, Drop> drops = new HashMap<>();
    private static final List<FallingStack> fallingStacks = new ArrayList<>();
    private static final Set<Integer> collectedPickups = new HashSet<>();
    private static int nextFallingId = 1;
    private static int lastSpawnPoint = -1;
    private static Drop latestDrop;
    private static final int[] inventory = new int[18];
    private static final int[] resources = new int[3];
    private static final boolean[] crafted = new boolean[19];
    private static int selectedPickaxe;
    private static final StringBuilder editHistory = new StringBuilder("[");
    private static boolean firstEdit = true;
    private static boolean initialized;
    private static boolean creativeMode;
    private static int chunkRevision;

    private static double x = 64;
    private static double z = 64;
    private static double y;
    private static double yaw;
    private static double verticalVelocity;
    private static boolean grounded = true;
    private static boolean jumpWasDown;
    private static double fallStartFeet;
    private static double opponentX = -100;
    private static double opponentY;
    private static double opponentZ = -100;
    private static int health = 100;

    private Game() { }

    @JSExport
    public static void voxelConfigureWorld(int width, int height, int depth) {
        if (initialized) return;
        if ((width != 128 && width != 256 && width != 512)
                || (depth != 128 && depth != 256 && depth != 512)
                || (height != 64 && height != 128 && height != 512)) return;
        worldWidth = width;
        worldHeight = height;
        worldDepth = depth;
    }

    public static void main(String[] args) {
        initialized = true;
        chooseSpawn(false);
        startClient();
    }

    private static void chooseSpawn(boolean avoidPrevious) {
        int[][] points = {
            {18, 18}, {50, 18}, {82, 18}, {18, 50}, {50, 50},
            {82, 50}, {18, 82}, {50, 82}, {82, 82}
        };
        int start = (int) (Math.random() * points.length);
        for (int attempt = 0; attempt < points.length; attempt++) {
            int index = (start + attempt) % points.length;
            if (avoidPrevious && points.length > 1 && index == lastSpawnPoint) continue;
            x = Math.max(3, Math.min(worldWidth - 4, worldWidth * points[index][0] / 100.0));
            z = Math.max(3, Math.min(worldDepth - 4, worldDepth * points[index][1] / 100.0));
            updateLoadedChunks();
            int surface = terrainHeight((int) x, (int) z);
            if (getBlock((int) x, surface + 1, (int) z) == AIR
                    && getBlock((int) x, surface + 2, (int) z) == AIR) {
                y = surface + 1.0 + EYE_HEIGHT;
                lastSpawnPoint = index;
                verticalVelocity = 0;
                grounded = true;
                return;
            }
        }
        x = worldWidth / 2.0;
        z = worldDepth / 2.0;
        updateLoadedChunks();
        y = terrainHeight((int) x, (int) z) + 1.0 + EYE_HEIGHT;
    }

    private static void generateChunk(int chunkX, int chunkZ) {
        Chunk chunk = new Chunk(worldHeight);
        chunks.put(chunkKey(chunkX, chunkZ), chunk);
        int startX = chunkX * CHUNK_SIZE;
        int startZ = chunkZ * CHUNK_SIZE;
        int endX = Math.min(worldWidth, startX + CHUNK_SIZE);
        int endZ = Math.min(worldDepth, startZ + CHUNK_SIZE);

        for (int bx = startX; bx < endX; bx++) {
            for (int bz = startZ; bz < endZ; bz++) {
                int top = terrainHeight(bx, bz);
                boolean beach = top <= 5 || noise(bx / 32.0, bz / 32.0, 4103) < -0.48;
                for (int by = 0; by <= top; by++) {
                    byte material = by == top
                            ? (randomValue(bx, bz, 8877) > 0.94 ? GRAVEL : (beach ? SAND : GRASS))
                            : (by >= top - 3 ? (beach ? SAND : DIRT) : STONE);
                    if (material == STONE) {
                        double ore = (randomValue(bx, bz + by * 997, 9001) + 1) * 0.5;
                        if (by < worldHeight / 5 && ore > 0.9988) material = CRYSTAL;
                        else if (ore > 0.989) material = COPPER_ORE;
                        else if (ore > 0.975) material = IRON_ORE;
                        else if (ore > 0.94) material = COAL_ORE;
                    }
                    chunk.set(bx - startX, by, bz - startZ, material, false);
                }
            }
        }

        for (int bx = Math.max(3, startX - 2); bx < Math.min(worldWidth - 3, endX + 2); bx++) {
            for (int bz = Math.max(3, startZ - 2); bz < Math.min(worldDepth - 3, endZ + 2); bz++) {
                if (Math.abs(bx - x) < 5 && Math.abs(bz - z) < 5) continue;
                if (noise(bx / 32.0, bz / 32.0, 4103) < -0.2
                        || randomValue(bx, bz, 8181) < 0.975) continue;
                int trunk = terrainHeight(bx, bz) + 1;
                int treeHeight = 3 + (int) Math.floor((randomValue(bx, bz, 771) + 1.0) * 2.0);
                treeHeight = Math.max(3, Math.min(6, treeHeight));
                for (int by = trunk; by < trunk + treeHeight; by++) {
                    setChunkTreeBlock(chunk, startX, startZ, bx, by, bz, WOOD);
                }
                int crownTop = trunk + treeHeight - 1;
                for (int layer = 0; layer < 3; layer++) {
                    int leafY = crownTop - layer;
                    int radius = layer == 2 ? 1 : 2;
                    for (int ox = -radius; ox <= radius; ox++) {
                        for (int oz = -radius; oz <= radius; oz++) {
                            if (Math.abs(ox) + Math.abs(oz) > radius * 2 - 1) continue;
                            setChunkTreeBlock(chunk, startX, startZ, bx + ox, leafY, bz + oz, LEAVES);
                        }
                    }
                }
                setChunkTreeBlock(chunk, startX, startZ, bx, crownTop + 1, bz, LEAVES);
            }
        }

        for (Map.Entry<Long, Byte> edit : editedBlocks.entrySet()) {
            int bx = (int) (edit.getKey() >> 20);
            int by = (int) ((edit.getKey() >> 10) & 1023);
            int bz = (int) (edit.getKey() & 1023);
            if (bx >= startX && bx < endX && bz >= startZ && bz < endZ) {
                chunk.set(bx - startX, by, bz - startZ, edit.getValue(), false);
            }
        }

        int pickupX = startX + CHUNK_SIZE / 2;
        int pickupZ = startZ + CHUNK_SIZE / 2;
        int pickupId = pickupX * worldDepth + pickupZ;
        if (pickupX < worldWidth && pickupZ < worldDepth && !collectedPickups.contains(pickupId)
                && randomValue(chunkX, chunkZ, 3033) > 0.58
                && (Math.abs(pickupX - x) > 12 || Math.abs(pickupZ - z) > 12)) {
            boolean medkit = randomValue(chunkX, chunkZ, 7717) > 0.68;
            int weapon = medkit ? 6 : Math.abs((int) (randomValue(chunkX, chunkZ, 4343) * 1000)) % 5 + 1;
            int amount = medkit ? 1 : weapon == 1 ? 12 : weapon == 2 ? 30 : weapon == 3 ? 6
                : weapon == 4 ? 24 : 5;
            pickups.put(pickupId, new Pickup(pickupId, pickupX + 0.5,
                    terrainHeight(pickupX, pickupZ) + 1.0, pickupZ + 0.5, weapon, amount));
        }
        chunkRevision++;
    }

    private static int terrainHeight(int bx, int bz) {
        double hills = noise(bx / 54.0, bz / 54.0, 101)
                * 4.0 + noise(bx / 22.0, bz / 22.0, 202)
                * 7.0 + noise(bx / 8.0, bz / 8.0, 303) * 2.5;
        int base = Math.max(6, Math.min(42, worldHeight / 4));
        return Math.max(2, Math.min(worldHeight - 5, base + (int) Math.round(hills)));
    }

    private static double noise(double x, double z, int salt) {
        int x0 = (int) Math.floor(x);
        int z0 = (int) Math.floor(z);
        double tx = smooth(x - x0);
        double tz = smooth(z - z0);
        double a = randomValue(x0, z0, salt);
        double b = randomValue(x0 + 1, z0, salt);
        double c = randomValue(x0, z0 + 1, salt);
        double d = randomValue(x0 + 1, z0 + 1, salt);
        return lerp(lerp(a, b, tx), lerp(c, d, tx), tz);
    }

    private static double randomValue(int x, int z, int salt) {
        long value = (long) x * 374761393L + (long) z * 668265263L + (long) salt * 1442695040888963407L;
        value = (value ^ (value >>> 13)) * 1274126177L;
        value ^= value >>> 16;
        return (value & 0x7fffffffL) / 1073741823.5 - 1.0;
    }

    private static double smooth(double value) {
        return value * value * (3 - 2 * value);
    }

    private static double lerp(double a, double b, double amount) {
        return a + (b - a) * amount;
    }

    private static int chunkKey(int chunkX, int chunkZ) {
        return chunkX * 1024 + chunkZ;
    }

    private static void setChunkTreeBlock(Chunk chunk, int startX, int startZ,
            int bx, int by, int bz, byte block) {
        if (bx < startX || bx >= startX + CHUNK_SIZE || bz < startZ || bz >= startZ + CHUNK_SIZE
                || by < 0 || by >= worldHeight || bx >= worldWidth || bz >= worldDepth) return;
        chunk.set(bx - startX, by, bz - startZ, block, true);
    }

    private static void updateLoadedChunks() {
        int centerX = (int) x / CHUNK_SIZE;
        int centerZ = (int) z / CHUNK_SIZE;
        for (int cx = Math.max(0, centerX - LOAD_RADIUS);
                cx <= Math.min((worldWidth - 1) / CHUNK_SIZE, centerX + LOAD_RADIUS); cx++) {
            for (int cz = Math.max(0, centerZ - LOAD_RADIUS);
                    cz <= Math.min((worldDepth - 1) / CHUNK_SIZE, centerZ + LOAD_RADIUS); cz++) {
                if (!chunks.containsKey(chunkKey(cx, cz))) generateChunk(cx, cz);
            }
        }
        Iterator<Map.Entry<Integer, Chunk>> iterator = chunks.entrySet().iterator();
        while (iterator.hasNext()) {
            int key = iterator.next().getKey();
            int cx = key / 1024;
            int cz = key % 1024;
            if (Math.abs(cx - centerX) > LOAD_RADIUS || Math.abs(cz - centerZ) > LOAD_RADIUS) {
                iterator.remove();
                Iterator<Map.Entry<Integer, Pickup>> pickupIterator = pickups.entrySet().iterator();
                while (pickupIterator.hasNext()) {
                    int id = pickupIterator.next().getKey();
                    int pickupChunkX = (id / worldDepth) / CHUNK_SIZE;
                    int pickupChunkZ = (id % worldDepth) / CHUNK_SIZE;
                    if (pickupChunkX == cx && pickupChunkZ == cz) pickupIterator.remove();
                }
                chunkRevision++;
            }
        }
    }

    private static int groundAt(int bx, int bz, double maxFeetY) {
        if (bx < 0 || bz < 0 || bx >= worldWidth || bz >= worldDepth) return 1;
        int highestReachableBlock = Math.min(worldHeight - 1,
            (int) Math.floor(maxFeetY + 0.001) - 1);
        for (int by = highestReachableBlock; by >= 0; by--) {
            byte block = getBlock(bx, by, bz);
            if (block != AIR) return by + 1;
        }
        return 1;
    }

    private static double groundAtPlayer(double px, double pz, double maxFeetY) {
        int minX = (int) Math.floor(px - PLAYER_RADIUS + 0.001);
        int maxX = (int) Math.floor(px + PLAYER_RADIUS - 0.001);
        int minZ = (int) Math.floor(pz - PLAYER_RADIUS + 0.001);
        int maxZ = (int) Math.floor(pz + PLAYER_RADIUS - 0.001);
        double support = 1;
        for (int bx = minX; bx <= maxX; bx++) {
            for (int bz = minZ; bz <= maxZ; bz++) {
                support = Math.max(support, groundAt(bx, bz, maxFeetY));
            }
        }
        return support;
    }

    private static int firstSolidBlock(double px, double feetY, double pz) {
        int minX = (int) Math.floor(px - PLAYER_RADIUS + 0.001);
        int maxX = (int) Math.floor(px + PLAYER_RADIUS - 0.001);
        int minZ = (int) Math.floor(pz - PLAYER_RADIUS + 0.001);
        int maxZ = (int) Math.floor(pz + PLAYER_RADIUS - 0.001);
        int minY = Math.max(0, (int) Math.floor(feetY + 0.001));
        int maxY = Math.min(worldHeight - 1,
                (int) Math.floor(feetY + PLAYER_HEIGHT - 0.001));
        for (int by = minY; by <= maxY; by++) {
            for (int bx = minX; bx <= maxX; bx++) {
                for (int bz = minZ; bz <= maxZ; bz++) {
                    if (getBlock(bx, by, bz) != AIR) return by;
                }
            }
        }
        return -1;
    }

    private static boolean inside(int bx, int by, int bz) {
        return bx >= 0 && by >= 0 && bz >= 0
                && bx < worldWidth && by < worldHeight && bz < worldDepth;
    }

    private static boolean isTransparentBlock(byte block) {
        return block == LEAVES || block == GLASS;
    }

    private static boolean isVisibleBlock(int bx, int by, int bz, byte block) {
        if (isTransparentBlock(block)) return true;
        byte neighbor = getBlock(bx - 1, by, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx + 1, by, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx, by - 1, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx, by + 1, bz);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx, by, bz - 1);
        if (neighbor == AIR || isTransparentBlock(neighbor)) return true;
        neighbor = getBlock(bx, by, bz + 1);
        return neighbor == AIR || isTransparentBlock(neighbor);
    }

    private static long blockKey(int bx, int by, int bz) {
        return ((long) bx << 20) | ((long) by << 10) | bz;
    }

    private static byte getBlock(int bx, int by, int bz) {
        if (!inside(bx, by, bz)) return AIR;
        Chunk chunk = chunks.get(chunkKey(bx / CHUNK_SIZE, bz / CHUNK_SIZE));
        return chunk == null ? AIR : chunk.get(bx % CHUNK_SIZE, by, bz % CHUNK_SIZE);
    }

    private static void setBlock(int bx, int by, int bz, byte block, boolean tree) {
        if (!inside(bx, by, bz)) return;
        Chunk chunk = chunks.get(chunkKey(bx / CHUNK_SIZE, bz / CHUNK_SIZE));
        if (chunk != null) chunk.set(bx % CHUNK_SIZE, by, bz % CHUNK_SIZE, block, tree);
    }

    private static boolean intersectsSolidBlock(double px, double feetY, double pz) {
        int minX = (int) Math.floor(px - PLAYER_RADIUS + 0.001);
        int maxX = (int) Math.floor(px + PLAYER_RADIUS - 0.001);
        int minZ = (int) Math.floor(pz - PLAYER_RADIUS + 0.001);
        int maxZ = (int) Math.floor(pz + PLAYER_RADIUS - 0.001);
        int minY = Math.max(0, (int) Math.floor(feetY + 0.001));
        int maxY = Math.min(worldHeight - 1,
                (int) Math.floor(feetY + PLAYER_HEIGHT - 0.001));
        for (int bx = minX; bx <= maxX; bx++) {
            for (int bz = minZ; bz <= maxZ; bz++) {
                for (int by = minY; by <= maxY; by++) {
                    if (getBlock(bx, by, bz) != AIR) return true;
                }
            }
        }
        return false;
    }

    private static double stepUpFeet(double px, double pz, double feetY) {
        double candidate = groundAtPlayer(px, pz, feetY + STEP_HEIGHT);
        double rise = candidate - feetY;
        if (rise <= 0.001 || rise > STEP_HEIGHT + 0.001
                || intersectsSolidBlock(px, candidate, pz)) return feetY;
        return candidate;
    }

    private static final class Chunk {
        private final byte[] blocks;
        private final boolean[] treeBlocks;

        private Chunk(int height) {
            blocks = new byte[CHUNK_SIZE * height * CHUNK_SIZE];
            treeBlocks = new boolean[blocks.length];
        }

        private int index(int bx, int by, int bz) {
            return (bx * worldHeight + by) * CHUNK_SIZE + bz;
        }

        private byte get(int bx, int by, int bz) {
            return blocks[index(bx, by, bz)];
        }

        private boolean isTree(int bx, int by, int bz) {
            return treeBlocks[index(bx, by, bz)];
        }

        private void set(int bx, int by, int bz, byte block, boolean tree) {
            int index = index(bx, by, bz);
            blocks[index] = block;
            treeBlocks[index] = tree;
        }
    }

    private static final class Pickup {
        private final int id;
        private final double x;
        private final double y;
        private final double z;
        private final int weapon;
        private final int amount;

        private Pickup(int id, double x, double y, double z, int weapon, int amount) {
            this.id = id;
            this.x = x;
            this.y = y;
            this.z = z;
            this.weapon = weapon;
            this.amount = amount;
        }
    }

    private static final class Drop {
        private final int id;
        private final double x;
        private final double y;
        private final double z;
        private final int type;
        private final int amount;

        private Drop(int id, double x, double y, double z, int type, int amount) {
            this.id = id;
            this.x = x;
            this.y = y;
            this.z = z;
            this.type = type;
            this.amount = amount;
        }
    }

    private static final class FallingStack {
        private final int id;
        private final int x;
        private final int z;
        private final byte[] blocks;
        private double bottomY;
        private double velocityY;

        private FallingStack(int id, int x, int z, int bottomY, byte[] blocks) {
            this.id = id;
            this.x = x;
            this.z = z;
            this.bottomY = bottomY;
            this.blocks = blocks;
        }
    }

    private static void startFallingColumn(int bx, int brokenY, int bz) {
        int top = brokenY + 1;
        while (top < worldHeight && getBlock(bx, top, bz) != AIR) top++;
        if (top <= brokenY + 1) return;
        byte[] falling = new byte[top - brokenY - 1];
        for (int y = brokenY + 1; y < top; y++) {
            byte block = getBlock(bx, y, bz);
            falling[y - brokenY - 1] = block;
            setBlock(bx, y, bz, AIR, false);
            editedBlocks.put(blockKey(bx, y, bz), AIR);
        }
        fallingStacks.add(new FallingStack(nextFallingId++, bx, bz, brokenY + 1, falling));
        chunkRevision++;
    }

    private static void updateFallingStacks(double dt) {
        Iterator<FallingStack> iterator = fallingStacks.iterator();
        while (iterator.hasNext()) {
            FallingStack stack = iterator.next();
            stack.velocityY -= 26.0 * dt;
            double nextY = stack.bottomY + stack.velocityY * dt;
            int supportY = -1;
            for (int by = Math.min(worldHeight - 1, (int) Math.floor(stack.bottomY) - 1); by >= 0; by--) {
                if (getBlock(stack.x, by, stack.z) != AIR) {
                    supportY = by;
                    break;
                }
            }
            for (FallingStack other : fallingStacks) {
                if (other == stack || other.x != stack.x || other.z != stack.z || other.bottomY >= stack.bottomY) continue;
                int otherTop = (int) Math.floor(other.bottomY + other.blocks.length - 0.001);
                if (otherTop >= supportY) supportY = otherTop;
            }
            double landingY = supportY + 1.0;
            if (nextY <= landingY) {
                stack.bottomY = landingY;
                for (int index = 0; index < stack.blocks.length; index++) {
                    int targetY = (int) landingY + index;
                    if (!inside(stack.x, targetY, stack.z)) continue;
                    setBlock(stack.x, targetY, stack.z, stack.blocks[index], false);
                    editedBlocks.put(blockKey(stack.x, targetY, stack.z), stack.blocks[index]);
                }
                iterator.remove();
                chunkRevision++;
            } else {
                stack.bottomY = nextY;
            }
        }
    }

    private static Drop createDrop(int bx, int by, int bz, int type, int amount) {
        int id = (int) (Math.random() * Integer.MAX_VALUE);
        while (drops.containsKey(id)) id = (int) (Math.random() * Integer.MAX_VALUE);
        Drop drop = new Drop(id, bx + 0.5, by + 1.25, bz + 0.5, type, amount);
        drops.put(id, drop);
        latestDrop = drop;
        return drop;
    }

    private static String dropJson(Drop drop) {
        return "{\"id\":" + drop.id + ",\"x\":" + drop.x + ",\"y\":" + drop.y
                + ",\"z\":" + drop.z + ",\"type\":" + drop.type
                + ",\"amount\":" + drop.amount + "}";
    }

    @JSExport
    public static String voxelTick(double dt, int input, double viewYaw) {
        yaw = viewYaw;
        dt = Math.min(dt, 0.05);
        if (health > 0) {
            double forward = ((input & 1) != 0 ? 1 : 0) - ((input & 2) != 0 ? 1 : 0);
            double side = ((input & 8) != 0 ? 1 : 0) - ((input & 4) != 0 ? 1 : 0);
            double length = Math.sqrt(forward * forward + side * side);
            if (length > 0) {
                forward /= length;
                side /= length;
                double speed = ((input & 16) != 0 ? 7.0 : 4.5) * dt;
                double nextX = x + (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed;
                double nextZ = z + (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed;
                double feetY = y - EYE_HEIGHT;
                if (nextX > 1 && nextX < worldWidth - 1) {
                    double stepFeet = grounded && intersectsSolidBlock(nextX, feetY, z)
                            ? stepUpFeet(nextX, z, feetY) : feetY;
                    if (stepFeet > feetY) {
                        y = stepFeet + EYE_HEIGHT;
                        grounded = true;
                        verticalVelocity = 0;
                        feetY = stepFeet;
                    }
                    if (!intersectsSolidBlock(nextX, feetY, z)) x = nextX;
                }
                if (nextZ > 1 && nextZ < worldDepth - 1) {
                    double stepFeet = grounded && intersectsSolidBlock(x, feetY, nextZ)
                            ? stepUpFeet(x, nextZ, feetY) : feetY;
                    if (stepFeet > feetY) {
                        y = stepFeet + EYE_HEIGHT;
                        grounded = true;
                        verticalVelocity = 0;
                        feetY = stepFeet;
                    }
                    if (!intersectsSolidBlock(x, feetY, nextZ)) z = nextZ;
                }
            }
            updateLoadedChunks();
            boolean jumpDown = (input & 32) != 0;
            if (jumpDown && !jumpWasDown && grounded) {
                verticalVelocity = 8.0;
                grounded = false;
                fallStartFeet = y - EYE_HEIGHT;
            }
            jumpWasDown = jumpDown;
            double feetY = y - EYE_HEIGHT;
            double maxSupportHeight = feetY + (grounded ? STEP_HEIGHT : 0.0);
            double floor = groundAtPlayer(x, z, maxSupportHeight) + EYE_HEIGHT;
            if (grounded && feetY - (floor - EYE_HEIGHT) > STEP_HEIGHT) {
                grounded = false;
                fallStartFeet = feetY;
            }
            if (!grounded) {
                verticalVelocity -= 22.0 * dt;
                double nextY = y + verticalVelocity * dt;
                double currentFeet = y - EYE_HEIGHT;
                double nextFeet = nextY - EYE_HEIGHT;
                double currentY = y;
                int ceiling = verticalVelocity > 0 ? firstSolidBlock(x, nextFeet, z) : -1;
                boolean landed = false;
                if (ceiling >= 0) {
                    y = currentY;
                    verticalVelocity = 0;
                } else {
                    double landingFloor = groundAtPlayer(x, z, currentFeet) + EYE_HEIGHT;
                    if (verticalVelocity < 0 && nextY <= landingFloor) {
                        y = landingFloor;
                        verticalVelocity = 0;
                        grounded = true;
                        landed = true;
                    } else {
                        y = nextY;
                    }
                }
                if (landed) {
                    double fallDistance = fallStartFeet - (y - EYE_HEIGHT);
                    int fallDamage = Math.max(0, (int) Math.floor((fallDistance - 3.0) * 10.0));
                    if (!creativeMode) health = Math.max(0, health - fallDamage);
                }
            } else {
                y = floor;
            }
        } else {
            jumpWasDown = false;
        }
        updateFallingStacks(dt);
        return "{\"x\":" + x + ",\"y\":" + y + ",\"z\":" + z
                + ",\"yaw\":" + yaw + ",\"health\":" + health + "}";
    }

    @JSExport
    public static String voxelWorld() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Map.Entry<Integer, Chunk> entry : chunks.entrySet()) {
            int chunkX = entry.getKey() / 1024;
            int chunkZ = entry.getKey() % 1024;
            int startX = chunkX * CHUNK_SIZE;
            int startZ = chunkZ * CHUNK_SIZE;
            Chunk chunk = entry.getValue();
            for (int localX = 0; localX < CHUNK_SIZE && startX + localX < worldWidth; localX++) {
                for (int by = 0; by < worldHeight; by++) {
                    for (int localZ = 0; localZ < CHUNK_SIZE && startZ + localZ < worldDepth; localZ++) {
                        byte block = chunk.get(localX, by, localZ);
                        if (block == AIR || !isVisibleBlock(startX + localX, by, startZ + localZ, block)) continue;
                        if (!first) json.append(',');
                        first = false;
                        json.append("{\"x\":").append(startX + localX).append(",\"y\":").append(by)
                                .append(",\"z\":").append(startZ + localZ).append(",\"t\":").append(block).append('}');
                    }
                }
            }
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelFallingBlocks() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (FallingStack stack : fallingStacks) {
            for (int index = 0; index < stack.blocks.length; index++) {
                if (!first) json.append(',');
                first = false;
                json.append("{\"id\":").append(stack.id * 1024 + index)
                        .append(",\"x\":").append(stack.x)
                        .append(",\"y\":").append(stack.bottomY + index)
                        .append(",\"z\":").append(stack.z)
                        .append(",\"t\":").append(stack.blocks[index]).append('}');
            }
        }
        return json.append(']').toString();
    }

    @JSExport
    public static int voxelChunkRevision() {
        return chunkRevision;
    }

    @JSExport
    public static int voxelWorldWidth() {
        return worldWidth;
    }

    @JSExport
    public static int voxelWorldHeight() {
        return worldHeight;
    }

    @JSExport
    public static int voxelWorldDepth() {
        return worldDepth;
    }

    @JSExport
    public static boolean voxelEdit(int bx, int by, int bz, boolean place, int type) {
        if (!inside(bx, by, bz)) return false;
        if (place) {
            if (!isPlaceable(type)) return false;
                if (type >= inventory.length || (!creativeMode && inventory[type] == 0)
                    || getBlock(bx, by, bz) != AIR) return false;
                double playerFeet = y - EYE_HEIGHT;
                double playerHead = playerFeet + PLAYER_HEIGHT;
                boolean overlapsPlayer = bx + 1 > x - PLAYER_RADIUS && bx < x + PLAYER_RADIUS
                    && by + 1 > playerFeet && by < playerHead
                    && bz + 1 > z - PLAYER_RADIUS && bz < z + PLAYER_RADIUS;
                if (overlapsPlayer) return false;
            setBlock(bx, by, bz, (byte) type, false);
            if (!creativeMode) inventory[type]--;
        } else {
            type = getBlock(bx, by, bz);
            if (type == AIR) return false;
            int requiredPickaxe = requiredPickaxeLevel(type);
            if (requiredPickaxe > pickaxeLevel()) return false;
            setBlock(bx, by, bz, AIR, false);
            startFallingColumn(bx, by, bz);
            int amount = type == WOOD && crafted[4] ? 2
                    : type == IRON_ORE && pickaxeLevel() >= 3 ? 2
                    : type == COPPER_ORE && crafted[3] ? 2 : 1;
            createDrop(bx, by, bz, type, amount);
        }
        editedBlocks.put(blockKey(bx, by, bz), place ? (byte) type : AIR);
        chunkRevision++;
        recordEdit(bx, by, bz, place, type);
        return true;
    }

    private static void recordEdit(int bx, int by, int bz, boolean place, int type) {
        if (!firstEdit) editHistory.append(',');
        firstEdit = false;
        editHistory.append("{\"x\":").append(bx).append(",\"y\":").append(by)
                .append(",\"z\":").append(bz).append(",\"place\":").append(place)
                .append(",\"type\":").append(type).append('}');
    }

    private static boolean isPlaceable(int type) {
        return (type >= GRASS && type <= LEAVES) || (type >= CRAFTING_TABLE && type <= CRYSTAL);
    }

    private static int requiredPickaxeLevel(int block) {
        if (block == STONE || block == COAL_ORE || block == COBBLESTONE) return 1;
        if (block == COPPER_ORE || block == IRON_ORE) return 2;
        if (block == CRYSTAL) return 3;
        return 0;
    }

    private static int pickaxeLevel() {
        if (selectedPickaxe == 3 && crafted[3]) return 3;
        if (selectedPickaxe == 15 && crafted[15]) return 2;
        if (selectedPickaxe == 14 && crafted[14]) return 1;
        return 0;
    }

    @JSExport
    public static boolean voxelSelectPickaxe(int recipe) {
        if ((recipe != 3 && recipe != 14 && recipe != 15) || !crafted[recipe]) return false;
        selectedPickaxe = recipe;
        return true;
    }

    @JSExport
    public static boolean voxelCanMine(int block) {
        return creativeMode || requiredPickaxeLevel(block) <= pickaxeLevel();
    }

    @JSExport
    public static void voxelSetCreative(boolean enabled) {
        creativeMode = enabled;
        for (int index = 0; index < inventory.length; index++) inventory[index] = 0;
        for (int index = 0; index < resources.length; index++) resources[index] = 0;
        for (int index = 0; index < crafted.length; index++) crafted[index] = false;
        selectedPickaxe = 0;
        health = 100;
        if (!creativeMode) return;
        for (int type = GRASS; type <= CRYSTAL; type++) {
            if (isPlaceable(type)) inventory[type] = 999;
        }
        inventory[MEDKIT_SLOT] = 999;
        for (int index = 0; index < resources.length; index++) resources[index] = 999;
        for (int index = 1; index < crafted.length; index++) crafted[index] = true;
        selectedPickaxe = 3;
    }

    @JSExport
    public static boolean voxelIsCreative() {
        return creativeMode;
    }

    @JSExport
    public static String voxelInventory() {
        StringBuilder json = new StringBuilder("[");
        for (int type = 0; type < inventory.length; type++) {
            if (type > 0) json.append(',');
            json.append(inventory[type]);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelResources() {
        return "[" + resources[0] + "," + resources[1] + "," + resources[2] + "]";
    }

    @JSExport
    public static boolean voxelCanCraft(int recipe) {
        if (recipe < 1 || recipe > 18) return false;
        if (creativeMode) return true;
        boolean repeatable = recipe == 1 || (recipe >= 8 && recipe <= 11);
        if (!repeatable && crafted[recipe]) return false;
        if (((recipe >= 2 && recipe <= 7) || recipe >= 12) && !nearCraftingTable()) return false;
        if (recipe == 1) return inventory[WOOD] >= 4;
        if (recipe == 2) return resources[0] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 3 || recipe == 4) return resources[0] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 5) return resources[0] >= 4 && resources[1] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 6) return resources[0] >= 7 && resources[1] >= 4
                && resources[2] >= 2 && inventory[WOOD] >= 2;
        if (recipe == 7) return resources[0] >= 6 && resources[1] >= 2
                && resources[2] >= 1 && inventory[WOOD] >= 2;
        if (recipe == 8) return inventory[WOOD] >= 1;
        if (recipe == 9) return inventory[STONE] >= 4;
        if (recipe == 10) return inventory[STONE] >= 4 && resources[2] >= 1;
        if (recipe == 11) return inventory[SAND] >= 4 && resources[2] >= 1;
        if (recipe == 12) return resources[0] >= 5 && resources[1] >= 3
                && resources[2] >= 2 && inventory[WOOD] >= 2;
        if (recipe == 14) return inventory[PLANKS] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 15) return inventory[COBBLESTONE] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 16) return resources[0] >= 3 && resources[1] >= 2;
        if (recipe == 17) return resources[0] >= 4 && resources[1] >= 3 && resources[2] >= 1;
        if (recipe == 18) return resources[0] >= 2 && resources[1] >= 4;
        return resources[0] >= 8 && resources[1] >= 5
                && resources[2] >= 3 && inventory[WOOD] >= 2;
    }

    @JSExport
    public static boolean voxelCraft(int recipe) {
        if (!voxelCanCraft(recipe)) return false;
        if (creativeMode) {
            crafted[recipe] = true;
            return true;
        }
        if (recipe == 1) {
            inventory[WOOD] -= 4;
            inventory[CRAFTING_TABLE]++;
        } else if (recipe == 2) {
            resources[0] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 3 || recipe == 4) {
            resources[0] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 5) {
            resources[0] -= 4;
            resources[1] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 6) {
            resources[0] -= 7;
            resources[1] -= 4;
            resources[2] -= 2;
            inventory[WOOD] -= 2;
        } else if (recipe == 7) {
            resources[0] -= 6;
            resources[1] -= 2;
            resources[2]--;
            inventory[WOOD] -= 2;
        } else if (recipe == 8) {
            inventory[WOOD]--;
            inventory[PLANKS] += 4;
        } else if (recipe == 9) {
            inventory[STONE] -= 4;
            inventory[COBBLESTONE] += 4;
        } else if (recipe == 10) {
            inventory[STONE] -= 4;
            resources[2]--;
            inventory[BRICKS] += 4;
        } else if (recipe == 11) {
            inventory[SAND] -= 4;
            resources[2]--;
            inventory[GLASS] += 4;
        } else if (recipe == 12) {
            resources[0] -= 5;
            resources[1] -= 3;
            resources[2] -= 2;
            inventory[WOOD] -= 2;
        } else if (recipe == 14) {
            inventory[PLANKS] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 15) {
            inventory[COBBLESTONE] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 16) {
            resources[0] -= 3;
            resources[1] -= 2;
        } else if (recipe == 17) {
            resources[0] -= 4;
            resources[1] -= 3;
            resources[2]--;
        } else if (recipe == 18) {
            resources[0] -= 2;
            resources[1] -= 4;
        } else {
            resources[0] -= 8;
            resources[1] -= 5;
            resources[2] -= 3;
            inventory[WOOD] -= 2;
        }
        crafted[recipe] = true;
        return true;
    }

    @JSExport
    public static boolean voxelHasCrafted(int item) {
        return item >= 1 && item < crafted.length && crafted[item];
    }

    @JSExport
    public static boolean voxelNearCraftingTable() {
        return nearCraftingTable();
    }

    private static boolean nearCraftingTable() {
        int centerX = (int) x;
        int centerY = (int) (y - 1.65);
        int centerZ = (int) z;
        for (int bx = centerX - 4; bx <= centerX + 4; bx++) {
            for (int bz = centerZ - 4; bz <= centerZ + 4; bz++) {
                for (int by = Math.max(0, centerY - 2); by <= Math.min(worldHeight - 1, centerY + 2); by++) {
                    if (getBlock(bx, by, bz) == CRAFTING_TABLE) return true;
                }
            }
        }
        return false;
    }

    @JSExport
    public static String voxelPickups() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Pickup pickup : pickups.values()) {
            if (!first) json.append(',');
            first = false;
            json.append("{\"id\":").append(pickup.id)
                    .append(",\"x\":").append(pickup.x).append(",\"y\":").append(pickup.y)
                    .append(",\"z\":").append(pickup.z).append(",\"weapon\":").append(pickup.weapon)
                    .append(",\"amount\":").append(pickup.amount).append('}');
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelDrops() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Drop drop : drops.values()) {
            if (!first) json.append(',');
            first = false;
            json.append(dropJson(drop));
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelLatestDrop() {
        return latestDrop == null ? "null" : dropJson(latestDrop);
    }

    @JSExport
    public static void voxelApplyDrop(int id, double dx, double dy, double dz, int type, int amount) {
        if (id < 0 || !inside((int) Math.floor(dx), (int) Math.floor(dy), (int) Math.floor(dz))
                || type <= AIR || type > CRYSTAL || amount < 1 || amount > 16) return;
        if (!drops.containsKey(id)) drops.put(id, new Drop(id, dx, dy, dz, type, amount));
    }

    @JSExport
    public static int voxelCollectDrop(int id) {
        Drop drop = drops.remove(id);
        if (drop == null) return 0;
        if (!creativeMode) {
            if (drop.type == IRON_ORE) resources[0] = Math.min(999, resources[0] + drop.amount);
            else if (drop.type == COPPER_ORE) resources[1] = Math.min(999, resources[1] + drop.amount);
            else if (drop.type == COAL_ORE) resources[2] = Math.min(999, resources[2] + drop.amount);
            else if (isPlaceable(drop.type)) {
                inventory[drop.type] = Math.min(999, inventory[drop.type] + drop.amount);
            }
        }
        chunkRevision++;
        return drop.type * 100 + drop.amount;
    }

    @JSExport
    public static void voxelApplyDropCollection(int id) {
        drops.remove(id);
        chunkRevision++;
    }

    @JSExport
    public static int voxelCollectPickup(int id) {
        Pickup pickup = pickups.remove(id);
        if (pickup == null) return 0;
        collectedPickups.add(id);
        chunkRevision++;
        if (pickup.weapon == 6) {
            if (!creativeMode) inventory[MEDKIT_SLOT] = Math.min(99, inventory[MEDKIT_SLOT] + pickup.amount);
            return -pickup.amount;
        }
        return pickup.weapon * 100 + pickup.amount;
    }

    @JSExport
    public static void voxelApplyPickup(int id) {
        collectedPickups.add(id);
        pickups.remove(id);
        chunkRevision++;
    }

    @JSExport
    public static String voxelPickupHistory() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (int id : collectedPickups) {
            if (id < 0) continue;
            if (!first) json.append(',');
            first = false;
            json.append(id);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static void voxelAddBlocks(int type, int amount) {
        if (!isPlaceable(type)) return;
        if (type >= inventory.length || amount < 1 || amount > 100) return;
        inventory[type] = creativeMode ? 999 : Math.min(999, inventory[type] + amount);
    }

    @JSExport
    public static boolean voxelUseMedkit() {
        if (inventory[MEDKIT_SLOT] <= 0 || health >= 100) return false;
        if (!creativeMode) inventory[MEDKIT_SLOT]--;
        health = Math.min(100, health + 40);
        return true;
    }

    @JSExport
    public static String voxelEditHistory() {
        return editHistory.toString() + "]";
    }

    @JSExport
    public static void voxelApplyEdit(int bx, int by, int bz, boolean place, int type) {
        if (!inside(bx, by, bz)) return;
        if (place && !isPlaceable(type)) return;
        if (place && type < inventory.length) {
            editedBlocks.put(blockKey(bx, by, bz), (byte) type);
            setBlock(bx, by, bz, (byte) type, false);
        } else if (!place) {
            editedBlocks.put(blockKey(bx, by, bz), AIR);
            setBlock(bx, by, bz, AIR, false);
            startFallingColumn(bx, by, bz);
        }
        chunkRevision++;
    }

    @JSExport
    public static void voxelRecordRemoteEdit(int bx, int by, int bz, boolean place, int type) {
        if (inside(bx, by, bz) && type > AIR && type < inventory.length) {
            recordEdit(bx, by, bz, place, type);
        }
    }

    @JSExport
    public static void voxelOpponent(double ox, double oy, double oz) {
        opponentX = ox;
        opponentY = oy;
        opponentZ = oz;
    }

    @JSExport
    public static boolean voxelAttack() {
        double dx = opponentX - x;
        double dy = opponentY - y;
        double dz = opponentZ - z;
        if (dx * dx + dy * dy + dz * dz > 16) return false;
        return true;
    }

    @JSExport
    public static void voxelHit(double ax, double ay, double az) {
        voxelMeleeHit(ax, ay, az, false);
    }

    @JSExport
    public static void voxelMeleeHit(double ax, double ay, double az, boolean sword) {
        double dx = ax - x;
        double dy = ay - y;
        double dz = az - z;
        if (dx * dx + dy * dy + dz * dz <= 16) {
            health = Math.max(0, health - (sword ? 40 : 25));
        }
    }

    @JSExport
    public static void voxelWeaponHit(int weapon) {
        int damage;
        if (weapon == 1) damage = 34;
        else if (weapon == 2) damage = 14;
        else if (weapon == 3) damage = 58;
        else if (weapon == 4) damage = 12;
        else if (weapon == 5) damage = 82;
        else return;
        health = Math.max(0, health - damage);
    }

    @JSExport
    public static void voxelRespawn() {
        chooseSpawn(true);
        jumpWasDown = false;
        health = 100;
    }

    @JSBody(script = "window.startVoxelClient();")
    private static native void startClient();
}
=======
package dev.voxel;

import org.teavm.jso.JSBody;
import org.teavm.jso.JSExport;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;

public final class Game {
    private static final int CHUNK_SIZE = 16;
    private static final int LOAD_RADIUS = 1;
    private static final byte AIR = 0;
    private static final byte GRASS = 1;
    private static final byte DIRT = 2;
    private static final byte STONE = 3;
    private static final byte WOOD = 4;
    private static final byte SAND = 5;
    private static final byte LEAVES = 6;
    private static final byte IRON_ORE = 7;
    private static final byte COPPER_ORE = 8;
    private static final byte COAL_ORE = 9;
    private static final byte CRAFTING_TABLE = 10;
    private static final byte PLANKS = 11;
    private static final byte COBBLESTONE = 12;
    private static final byte BRICKS = 13;
    private static final byte GLASS = 14;
    private static final byte GRAVEL = 15;
    private static int worldWidth = 128;
    private static int worldHeight = 64;
    private static int worldDepth = 128;
    private static final Map<Integer, Chunk> chunks = new HashMap<>();
    private static final Map<Long, Byte> editedBlocks = new HashMap<>();
    private static final Map<Integer, Pickup> pickups = new HashMap<>();
    private static final Set<Integer> collectedPickups = new HashSet<>();
    private static final int[] inventory = new int[] { 0, 0, 0, 0, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 };
    private static final int[] resources = new int[3];
    private static final boolean[] crafted = new boolean[14];
    private static final StringBuilder editHistory = new StringBuilder("[");
    private static boolean firstEdit = true;
    private static boolean initialized;
    private static int chunkRevision;

    private static double x = 64;
    private static double z = 64;
    private static double y;
    private static double yaw;
    private static double verticalVelocity;
    private static boolean grounded = true;
    private static boolean jumpWasDown;
    private static double opponentX = -100;
    private static double opponentY;
    private static double opponentZ = -100;
    private static int health = 100;

    private Game() { }

    @JSExport
    public static void voxelConfigureWorld(int width, int height, int depth) {
        if (initialized) return;
        if ((width != 128 && width != 256 && width != 512)
                || (depth != 128 && depth != 256 && depth != 512)
                || (height != 64 && height != 128 && height != 512)) return;
        worldWidth = width;
        worldHeight = height;
        worldDepth = depth;
    }

    public static void main(String[] args) {
        initialized = true;
        x = worldWidth / 2.0;
        z = worldDepth / 2.0;
        updateLoadedChunks();
        y = groundAt((int) x, (int) z) + 1.65;
        startClient();
    }

    private static void generateChunk(int chunkX, int chunkZ) {
        Chunk chunk = new Chunk(worldHeight);
        chunks.put(chunkKey(chunkX, chunkZ), chunk);
        int startX = chunkX * CHUNK_SIZE;
        int startZ = chunkZ * CHUNK_SIZE;
        int endX = Math.min(worldWidth, startX + CHUNK_SIZE);
        int endZ = Math.min(worldDepth, startZ + CHUNK_SIZE);

        for (int bx = startX; bx < endX; bx++) {
            for (int bz = startZ; bz < endZ; bz++) {
                int top = terrainHeight(bx, bz);
                boolean beach = top <= 5 || noise(bx / 32.0, bz / 32.0, 4103) < -0.48;
                for (int by = 0; by <= top; by++) {
                    byte material = by == top
                            ? (randomValue(bx, bz, 8877) > 0.94 ? GRAVEL : (beach ? SAND : GRASS))
                            : (by >= top - 3 ? (beach ? SAND : DIRT) : STONE);
                    if (material == STONE) {
                        double ore = (randomValue(bx, bz + by * 997, 9001) + 1) * 0.5;
                        if (ore > 0.989) material = COPPER_ORE;
                        else if (ore > 0.975) material = IRON_ORE;
                        else if (ore > 0.94) material = COAL_ORE;
                    }
                    chunk.set(bx - startX, by, bz - startZ, material, false);
                }
            }
        }

        for (int bx = Math.max(3, startX - 2); bx < Math.min(worldWidth - 3, endX + 2); bx++) {
            for (int bz = Math.max(3, startZ - 2); bz < Math.min(worldDepth - 3, endZ + 2); bz++) {
                if (Math.abs(bx - x) < 5 && Math.abs(bz - z) < 5) continue;
                if (noise(bx / 32.0, bz / 32.0, 4103) < -0.2
                        || randomValue(bx, bz, 8181) < 0.975) continue;
                int trunk = terrainHeight(bx, bz) + 1;
                for (int by = trunk; by < trunk + 3; by++) {
                    setChunkTreeBlock(chunk, startX, startZ, bx, by, bz, WOOD);
                }
                for (int ox = -2; ox <= 2; ox++) {
                    for (int oz = -2; oz <= 2; oz++) {
                        if (Math.abs(ox) + Math.abs(oz) > 3) continue;
                        setChunkTreeBlock(chunk, startX, startZ, bx + ox, trunk + 2, bz + oz, LEAVES);
                    }
                }
            }
        }

        for (Map.Entry<Long, Byte> edit : editedBlocks.entrySet()) {
            int bx = (int) (edit.getKey() >> 20);
            int by = (int) ((edit.getKey() >> 10) & 1023);
            int bz = (int) (edit.getKey() & 1023);
            if (bx >= startX && bx < endX && bz >= startZ && bz < endZ) {
                chunk.set(bx - startX, by, bz - startZ, edit.getValue(), false);
            }
        }

        int pickupX = startX + CHUNK_SIZE / 2;
        int pickupZ = startZ + CHUNK_SIZE / 2;
        int pickupId = pickupX * worldDepth + pickupZ;
        if (pickupX < worldWidth && pickupZ < worldDepth && !collectedPickups.contains(pickupId)
                && randomValue(chunkX, chunkZ, 3033) > 0.58
                && (Math.abs(pickupX - x) > 12 || Math.abs(pickupZ - z) > 12)) {
            int weapon = Math.abs((int) (randomValue(chunkX, chunkZ, 4343) * 1000)) % 5 + 1;
            int amount = weapon == 1 ? 12 : weapon == 2 ? 30 : weapon == 3 ? 6
                    : weapon == 4 ? 24 : 5;
            pickups.put(pickupId, new Pickup(pickupId, pickupX + 0.5,
                    terrainHeight(pickupX, pickupZ) + 0.5, pickupZ + 0.5, weapon, amount));
        }
        chunkRevision++;
    }

    private static int terrainHeight(int bx, int bz) {
        double hills = noise(bx / 54.0, bz / 54.0, 101)
                * 4.0 + noise(bx / 22.0, bz / 22.0, 202)
                * 7.0 + noise(bx / 8.0, bz / 8.0, 303) * 2.5;
        int base = Math.max(6, Math.min(42, worldHeight / 4));
        return Math.max(2, Math.min(worldHeight - 5, base + (int) Math.round(hills)));
    }

    private static double noise(double x, double z, int salt) {
        int x0 = (int) Math.floor(x);
        int z0 = (int) Math.floor(z);
        double tx = smooth(x - x0);
        double tz = smooth(z - z0);
        double a = randomValue(x0, z0, salt);
        double b = randomValue(x0 + 1, z0, salt);
        double c = randomValue(x0, z0 + 1, salt);
        double d = randomValue(x0 + 1, z0 + 1, salt);
        return lerp(lerp(a, b, tx), lerp(c, d, tx), tz);
    }

    private static double randomValue(int x, int z, int salt) {
        long value = (long) x * 374761393L + (long) z * 668265263L + (long) salt * 1442695040888963407L;
        value = (value ^ (value >>> 13)) * 1274126177L;
        value ^= value >>> 16;
        return (value & 0x7fffffffL) / 1073741823.5 - 1.0;
    }

    private static double smooth(double value) {
        return value * value * (3 - 2 * value);
    }

    private static double lerp(double a, double b, double amount) {
        return a + (b - a) * amount;
    }

    private static int chunkKey(int chunkX, int chunkZ) {
        return chunkX * 1024 + chunkZ;
    }

    private static void setChunkTreeBlock(Chunk chunk, int startX, int startZ,
            int bx, int by, int bz, byte block) {
        if (bx < startX || bx >= startX + CHUNK_SIZE || bz < startZ || bz >= startZ + CHUNK_SIZE
                || by < 0 || by >= worldHeight || bx >= worldWidth || bz >= worldDepth) return;
        chunk.set(bx - startX, by, bz - startZ, block, true);
    }

    private static void updateLoadedChunks() {
        int centerX = (int) x / CHUNK_SIZE;
        int centerZ = (int) z / CHUNK_SIZE;
        for (int cx = Math.max(0, centerX - LOAD_RADIUS);
                cx <= Math.min((worldWidth - 1) / CHUNK_SIZE, centerX + LOAD_RADIUS); cx++) {
            for (int cz = Math.max(0, centerZ - LOAD_RADIUS);
                    cz <= Math.min((worldDepth - 1) / CHUNK_SIZE, centerZ + LOAD_RADIUS); cz++) {
                if (!chunks.containsKey(chunkKey(cx, cz))) generateChunk(cx, cz);
            }
        }
        Iterator<Map.Entry<Integer, Chunk>> iterator = chunks.entrySet().iterator();
        while (iterator.hasNext()) {
            int key = iterator.next().getKey();
            int cx = key / 1024;
            int cz = key % 1024;
            if (Math.abs(cx - centerX) > LOAD_RADIUS || Math.abs(cz - centerZ) > LOAD_RADIUS) {
                iterator.remove();
                Iterator<Map.Entry<Integer, Pickup>> pickupIterator = pickups.entrySet().iterator();
                while (pickupIterator.hasNext()) {
                    int id = pickupIterator.next().getKey();
                    int pickupChunkX = (id / worldDepth) / CHUNK_SIZE;
                    int pickupChunkZ = (id % worldDepth) / CHUNK_SIZE;
                    if (pickupChunkX == cx && pickupChunkZ == cz) pickupIterator.remove();
                }
                chunkRevision++;
            }
        }
    }

    private static int groundAt(int bx, int bz) {
        if (bx < 0 || bz < 0 || bx >= worldWidth || bz >= worldDepth) return 1;
        for (int by = worldHeight - 1; by >= 0; by--) {
            byte block = getBlock(bx, by, bz);
            if (block != AIR && block != LEAVES && block != WOOD) return by + 1;
        }
        return 1;
    }

    private static boolean inside(int bx, int by, int bz) {
        return bx >= 0 && by >= 0 && bz >= 0
                && bx < worldWidth && by < worldHeight && bz < worldDepth;
    }

    private static long blockKey(int bx, int by, int bz) {
        return ((long) bx << 20) | ((long) by << 10) | bz;
    }

    private static byte getBlock(int bx, int by, int bz) {
        if (!inside(bx, by, bz)) return AIR;
        Chunk chunk = chunks.get(chunkKey(bx / CHUNK_SIZE, bz / CHUNK_SIZE));
        return chunk == null ? AIR : chunk.get(bx % CHUNK_SIZE, by, bz % CHUNK_SIZE);
    }

    private static void setBlock(int bx, int by, int bz, byte block, boolean tree) {
        if (!inside(bx, by, bz)) return;
        Chunk chunk = chunks.get(chunkKey(bx / CHUNK_SIZE, bz / CHUNK_SIZE));
        if (chunk != null) chunk.set(bx % CHUNK_SIZE, by, bz % CHUNK_SIZE, block, tree);
    }

    private static boolean intersectsTree(double px, double feetY, double pz) {
        double radius = 0.28;
        int minX = (int) Math.floor(px - radius);
        int maxX = (int) Math.floor(px + radius);
        int minZ = (int) Math.floor(pz - radius);
        int maxZ = (int) Math.floor(pz + radius);
        int minY = Math.max(0, (int) Math.floor(feetY + 0.001));
        int maxY = Math.min(worldHeight - 1, (int) Math.floor(feetY + 1.8 - 0.001));
        for (int bx = minX; bx <= maxX; bx++) {
            for (int bz = minZ; bz <= maxZ; bz++) {
                if (bx < 0 || bz < 0 || bx >= worldWidth || bz >= worldDepth) continue;
                for (int by = minY; by <= maxY; by++) {
                    Chunk chunk = chunks.get(chunkKey(bx / CHUNK_SIZE, bz / CHUNK_SIZE));
                    if (chunk != null && chunk.isTree(bx % CHUNK_SIZE, by, bz % CHUNK_SIZE)) return true;
                }
            }
        }
        return false;
    }

    private static final class Chunk {
        private final byte[] blocks;
        private final boolean[] treeBlocks;

        private Chunk(int height) {
            blocks = new byte[CHUNK_SIZE * height * CHUNK_SIZE];
            treeBlocks = new boolean[blocks.length];
        }

        private int index(int bx, int by, int bz) {
            return (bx * worldHeight + by) * CHUNK_SIZE + bz;
        }

        private byte get(int bx, int by, int bz) {
            return blocks[index(bx, by, bz)];
        }

        private boolean isTree(int bx, int by, int bz) {
            return treeBlocks[index(bx, by, bz)];
        }

        private void set(int bx, int by, int bz, byte block, boolean tree) {
            int index = index(bx, by, bz);
            blocks[index] = block;
            treeBlocks[index] = tree;
        }
    }

    private static final class Pickup {
        private final int id;
        private final double x;
        private final double y;
        private final double z;
        private final int weapon;
        private final int amount;

        private Pickup(int id, double x, double y, double z, int weapon, int amount) {
            this.id = id;
            this.x = x;
            this.y = y;
            this.z = z;
            this.weapon = weapon;
            this.amount = amount;
        }
    }

    @JSExport
    public static String voxelTick(double dt, int input, double viewYaw) {
        yaw = viewYaw;
        dt = Math.min(dt, 0.05);
        if (health > 0) {
            double forward = ((input & 1) != 0 ? 1 : 0) - ((input & 2) != 0 ? 1 : 0);
            double side = ((input & 8) != 0 ? 1 : 0) - ((input & 4) != 0 ? 1 : 0);
            double length = Math.sqrt(forward * forward + side * side);
            if (length > 0) {
                forward /= length;
                side /= length;
                double speed = ((input & 16) != 0 ? 7.0 : 4.5) * dt;
                double nextX = x + (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed;
                double nextZ = z + (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed;
                double feetY = y - 1.65;
                if (nextX > 1 && nextX < worldWidth - 1 && !intersectsTree(nextX, feetY, z)) x = nextX;
                if (nextZ > 1 && nextZ < worldDepth - 1 && !intersectsTree(x, feetY, nextZ)) z = nextZ;
            }
            updateLoadedChunks();
            boolean jumpDown = (input & 32) != 0;
            if (jumpDown && !jumpWasDown && grounded) {
                verticalVelocity = 8.0;
                grounded = false;
            }
            jumpWasDown = jumpDown;
            double floor = groundAt((int) x, (int) z) + 1.65;
            if (!grounded) {
                verticalVelocity -= 22.0 * dt;
                double nextY = y + verticalVelocity * dt;
                if (verticalVelocity > 0 && intersectsTree(x, nextY - 1.65, z)) {
                    verticalVelocity = 0;
                } else {
                    y = nextY;
                }
                if (y <= floor) {
                    y = floor;
                    verticalVelocity = 0;
                    grounded = true;
                }
            } else {
                y = floor;
            }
        } else {
            jumpWasDown = false;
        }
        return "{\"x\":" + x + ",\"y\":" + y + ",\"z\":" + z
                + ",\"yaw\":" + yaw + ",\"health\":" + health + "}";
    }

    @JSExport
    public static String voxelWorld() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Map.Entry<Integer, Chunk> entry : chunks.entrySet()) {
            int chunkX = entry.getKey() / 1024;
            int chunkZ = entry.getKey() % 1024;
            int startX = chunkX * CHUNK_SIZE;
            int startZ = chunkZ * CHUNK_SIZE;
            Chunk chunk = entry.getValue();
            for (int localX = 0; localX < CHUNK_SIZE && startX + localX < worldWidth; localX++) {
                for (int by = 0; by < worldHeight; by++) {
                    for (int localZ = 0; localZ < CHUNK_SIZE && startZ + localZ < worldDepth; localZ++) {
                        byte block = chunk.get(localX, by, localZ);
                        if (block == AIR) continue;
                        if (!first) json.append(',');
                        first = false;
                        json.append("{\"x\":").append(startX + localX).append(",\"y\":").append(by)
                                .append(",\"z\":").append(startZ + localZ).append(",\"t\":").append(block).append('}');
                    }
                }
            }
        }
        return json.append(']').toString();
    }

    @JSExport
    public static int voxelChunkRevision() {
        return chunkRevision;
    }

    @JSExport
    public static int voxelWorldWidth() {
        return worldWidth;
    }

    @JSExport
    public static int voxelWorldHeight() {
        return worldHeight;
    }

    @JSExport
    public static int voxelWorldDepth() {
        return worldDepth;
    }

    @JSExport
    public static boolean voxelEdit(int bx, int by, int bz, boolean place, int type) {
        if (!inside(bx, by, bz)) return false;
        if (place) {
            if (!isPlaceable(type)) return false;
            if (type >= inventory.length || inventory[type] == 0
                    || getBlock(bx, by, bz) != AIR) return false;
            double dx = bx + 0.5 - x;
            double dz = bz + 0.5 - z;
            if (dx * dx + dz * dz < 1.2) return false;
            setBlock(bx, by, bz, (byte) type, false);
            inventory[type]--;
        } else {
            type = getBlock(bx, by, bz);
            if (type == AIR) return false;
            setBlock(bx, by, bz, AIR, false);
            if (type == IRON_ORE) {
                resources[0] = Math.min(999, resources[0] + (crafted[3] ? 2 : 1));
            } else if (type == COPPER_ORE) {
                resources[1] = Math.min(999, resources[1] + (crafted[3] ? 2 : 1));
            } else if (type == COAL_ORE) {
                resources[2] = Math.min(999, resources[2] + 1);
            } else if (type < inventory.length) {
                int amount = type == WOOD && crafted[4] ? 2 : 1;
                inventory[type] = Math.min(999, inventory[type] + amount);
            }
        }
        editedBlocks.put(blockKey(bx, by, bz), place ? (byte) type : AIR);
        chunkRevision++;
        recordEdit(bx, by, bz, place, type);
        return true;
    }

    private static void recordEdit(int bx, int by, int bz, boolean place, int type) {
        if (!firstEdit) editHistory.append(',');
        firstEdit = false;
        editHistory.append("{\"x\":").append(bx).append(",\"y\":").append(by)
                .append(",\"z\":").append(bz).append(",\"place\":").append(place)
                .append(",\"type\":").append(type).append('}');
    }

    private static boolean isPlaceable(int type) {
        return (type >= GRASS && type <= LEAVES) || (type >= CRAFTING_TABLE && type <= GRAVEL);
    }

    @JSExport
    public static String voxelInventory() {
        StringBuilder json = new StringBuilder("[");
        for (int type = 0; type < inventory.length; type++) {
            if (type > 0) json.append(',');
            json.append(inventory[type]);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static String voxelResources() {
        return "[" + resources[0] + "," + resources[1] + "," + resources[2] + "]";
    }

    @JSExport
    public static boolean voxelCanCraft(int recipe) {
        if (recipe < 1 || recipe > 13) return false;
        boolean repeatable = recipe == 1 || (recipe >= 8 && recipe <= 11);
        if (!repeatable && crafted[recipe]) return false;
        if (((recipe >= 2 && recipe <= 7) || recipe >= 12) && !nearCraftingTable()) return false;
        if (recipe == 1) return inventory[WOOD] >= 4;
        if (recipe == 2) return resources[0] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 3 || recipe == 4) return resources[0] >= 3 && inventory[WOOD] >= 2;
        if (recipe == 5) return resources[0] >= 4 && resources[1] >= 2 && inventory[WOOD] >= 1;
        if (recipe == 6) return resources[0] >= 7 && resources[1] >= 4
                && resources[2] >= 2 && inventory[WOOD] >= 2;
        if (recipe == 7) return resources[0] >= 6 && resources[1] >= 2
                && resources[2] >= 1 && inventory[WOOD] >= 2;
        if (recipe == 8) return inventory[WOOD] >= 1;
        if (recipe == 9) return inventory[STONE] >= 4;
        if (recipe == 10) return inventory[STONE] >= 4 && resources[2] >= 1;
        if (recipe == 11) return inventory[SAND] >= 4 && resources[2] >= 1;
        if (recipe == 12) return resources[0] >= 5 && resources[1] >= 3
                && resources[2] >= 2 && inventory[WOOD] >= 2;
        return resources[0] >= 8 && resources[1] >= 5
                && resources[2] >= 3 && inventory[WOOD] >= 2;
    }

    @JSExport
    public static boolean voxelCraft(int recipe) {
        if (!voxelCanCraft(recipe)) return false;
        if (recipe == 1) {
            inventory[WOOD] -= 4;
            inventory[CRAFTING_TABLE]++;
        } else if (recipe == 2) {
            resources[0] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 3 || recipe == 4) {
            resources[0] -= 3;
            inventory[WOOD] -= 2;
        } else if (recipe == 5) {
            resources[0] -= 4;
            resources[1] -= 2;
            inventory[WOOD]--;
        } else if (recipe == 6) {
            resources[0] -= 7;
            resources[1] -= 4;
            resources[2] -= 2;
            inventory[WOOD] -= 2;
        } else if (recipe == 7) {
            resources[0] -= 6;
            resources[1] -= 2;
            resources[2]--;
            inventory[WOOD] -= 2;
        } else if (recipe == 8) {
            inventory[WOOD]--;
            inventory[PLANKS] += 4;
        } else if (recipe == 9) {
            inventory[STONE] -= 4;
            inventory[COBBLESTONE] += 4;
        } else if (recipe == 10) {
            inventory[STONE] -= 4;
            resources[2]--;
            inventory[BRICKS] += 4;
        } else if (recipe == 11) {
            inventory[SAND] -= 4;
            resources[2]--;
            inventory[GLASS] += 4;
        } else if (recipe == 12) {
            resources[0] -= 5;
            resources[1] -= 3;
            resources[2] -= 2;
            inventory[WOOD] -= 2;
        } else {
            resources[0] -= 8;
            resources[1] -= 5;
            resources[2] -= 3;
            inventory[WOOD] -= 2;
        }
        crafted[recipe] = true;
        return true;
    }

    @JSExport
    public static boolean voxelHasCrafted(int item) {
        return item >= 1 && item < crafted.length && crafted[item];
    }

    @JSExport
    public static boolean voxelNearCraftingTable() {
        return nearCraftingTable();
    }

    private static boolean nearCraftingTable() {
        int centerX = (int) x;
        int centerY = (int) (y - 1.65);
        int centerZ = (int) z;
        for (int bx = centerX - 4; bx <= centerX + 4; bx++) {
            for (int bz = centerZ - 4; bz <= centerZ + 4; bz++) {
                for (int by = Math.max(0, centerY - 2); by <= Math.min(worldHeight - 1, centerY + 2); by++) {
                    if (getBlock(bx, by, bz) == CRAFTING_TABLE) return true;
                }
            }
        }
        return false;
    }

    @JSExport
    public static String voxelPickups() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (Pickup pickup : pickups.values()) {
            if (!first) json.append(',');
            first = false;
            json.append("{\"id\":").append(pickup.id)
                    .append(",\"x\":").append(pickup.x).append(",\"y\":").append(pickup.y)
                    .append(",\"z\":").append(pickup.z).append(",\"weapon\":").append(pickup.weapon)
                    .append(",\"amount\":").append(pickup.amount).append('}');
        }
        return json.append(']').toString();
    }

    @JSExport
    public static int voxelCollectPickup(int id) {
        Pickup pickup = pickups.remove(id);
        if (pickup == null) return 0;
        collectedPickups.add(id);
        chunkRevision++;
        return pickup.weapon * 100 + pickup.amount;
    }

    @JSExport
    public static void voxelApplyPickup(int id) {
        collectedPickups.add(id);
        pickups.remove(id);
        chunkRevision++;
    }

    @JSExport
    public static String voxelPickupHistory() {
        StringBuilder json = new StringBuilder("[");
        boolean first = true;
        for (int id : collectedPickups) {
            if (id < 0) continue;
            if (!first) json.append(',');
            first = false;
            json.append(id);
        }
        return json.append(']').toString();
    }

    @JSExport
    public static void voxelAddBlocks(int type, int amount) {
        if (!isPlaceable(type)) return;
        if (type >= inventory.length || amount < 1 || amount > 100) return;
        inventory[type] = Math.min(999, inventory[type] + amount);
    }

    @JSExport
    public static String voxelEditHistory() {
        return editHistory.toString() + "]";
    }

    @JSExport
    public static void voxelApplyEdit(int bx, int by, int bz, boolean place, int type) {
        if (!inside(bx, by, bz)) return;
        if (place && !isPlaceable(type)) return;
        if (place && type < inventory.length) {
            editedBlocks.put(blockKey(bx, by, bz), (byte) type);
            setBlock(bx, by, bz, (byte) type, false);
        } else if (!place) {
            editedBlocks.put(blockKey(bx, by, bz), AIR);
            setBlock(bx, by, bz, AIR, false);
        }
        chunkRevision++;
    }

    @JSExport
    public static void voxelRecordRemoteEdit(int bx, int by, int bz, boolean place, int type) {
        if (inside(bx, by, bz) && type > AIR && type < inventory.length) {
            recordEdit(bx, by, bz, place, type);
        }
    }

    @JSExport
    public static void voxelOpponent(double ox, double oy, double oz) {
        opponentX = ox;
        opponentY = oy;
        opponentZ = oz;
    }

    @JSExport
    public static boolean voxelAttack() {
        double dx = opponentX - x;
        double dy = opponentY - y;
        double dz = opponentZ - z;
        if (dx * dx + dy * dy + dz * dz > 16) return false;
        return true;
    }

    @JSExport
    public static void voxelHit(double ax, double ay, double az) {
        voxelMeleeHit(ax, ay, az, false);
    }

    @JSExport
    public static void voxelMeleeHit(double ax, double ay, double az, boolean sword) {
        double dx = ax - x;
        double dy = ay - y;
        double dz = az - z;
        if (dx * dx + dy * dy + dz * dz <= 16) {
            health = Math.max(0, health - (sword ? 40 : 25));
        }
    }

    @JSExport
    public static void voxelWeaponHit(int weapon) {
        int damage;
        if (weapon == 1) damage = 34;
        else if (weapon == 2) damage = 14;
        else if (weapon == 3) damage = 58;
        else if (weapon == 4) damage = 12;
        else if (weapon == 5) damage = 82;
        else return;
        health = Math.max(0, health - damage);
    }

    @JSExport
    public static void voxelRespawn() {
        x = worldWidth / 2.0;
        z = worldDepth / 2.0;
        updateLoadedChunks();
        y = groundAt((int) x, (int) z) + 1.65;
        verticalVelocity = 0;
        grounded = true;
        jumpWasDown = false;
        health = 100;
    }

    @JSBody(script = "window.startVoxelClient();")
    private static native void startClient();
}
>>>>>>> e4cc6d74b51273e929ed5a239b44a0d7edd3633b
