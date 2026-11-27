import { describe, expect, it } from "vitest";
import { can, invitableRoles, isRole } from "@/lib/roles";

describe("rôles", () => {
  it("l'admin peut tout, le responsable gère sa boutique, le collaborateur consulte", () => {
    expect([can.manageStores("owner"), can.manageCards("owner"), can.manageTeam("owner"), can.manageOrganization("owner")]).toEqual([true, true, true, true]);
    expect([can.manageStores("manager"), can.editStore("manager"), can.manageCards("manager"), can.manageTeam("manager"), can.manageOrganization("manager")]).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
    expect([can.editStore("collaborator"), can.manageCards("collaborator"), can.manageTeam("collaborator")]).toEqual([false, false, false]);
  });

  it("qui peut inviter qui", () => {
    expect(invitableRoles("owner")).toEqual(["owner", "manager", "collaborator"]);
    expect(invitableRoles("manager")).toEqual(["collaborator"]);
    expect(invitableRoles("collaborator")).toEqual([]);
    expect(invitableRoles(null)).toEqual([]);
  });

  it("valide les rôles reçus d'un formulaire", () => {
    expect(isRole("collaborator")).toBe(true);
    expect(isRole("admin")).toBe(false);
    expect(isRole("")).toBe(false);
  });
});
