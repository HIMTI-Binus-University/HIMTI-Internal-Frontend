let lastDoor: { box: DOMRect; at: number } | null = null;

/** Keeps where the cube stood on the home page when someone chose to go in. */
export const rememberDoor = (door: Element | null) => {
  lastDoor = door && { box: door.getBoundingClientRect(), at: Date.now() };
};

/** That spot, for as long as the login page is still arriving from it. */
export const recentDoor = () =>
  lastDoor && Date.now() - lastDoor.at < 1000 ? lastDoor.box : null;
