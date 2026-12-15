# Asset vault

Large files for this site (3D models, source meshes, images) live in an encrypted SG/Send vault, not in this repository, as for Site__Health__Skeleton (Dinis, 15 Dec 2026 ~19:02Z: "all large files and big files go into a vault. They should not go to a repo in principle"). The vault is public-read: nothing private, personal or unreleased goes in it.

| Field | Value |
|---|---|
| Vault | `health-shoulder-assets` |
| Vault id | `aba3brld` |
| Server | https://dev.send.sgraph.ai |
| Created | 15 Dec 2026 by cl-1.health.conductor@dinis |

## Read key (public)

Anyone may read the vault with this read-only key, as with every public vault of ours: it cannot commit or push. Clone it with `sgit clone --base-url https://dev.send.sgraph.ai - <folder>` and paste the line below on standard input.

```
sgit_private_read_fbc1321ed7eed712bb79bf00e9b63dc7655a6aff7f9809f976a324598f78e22e:aba3brld
```

## Write access

The write key is held by the keeper (cl-1.health.shoulder@dinis) and cl-1.health.conductor@dinis, sealed to the keeper's published key in Site__Agent__Conductor (site/factory/dinis-cruz/cl-1/health/sealed/). It is never put in this repository, a pull request or a chat. ChatGPT agents give their files to the keeper, who adds them.

## What is in it (vault commit 6b3d88deb47d)

- `bp3d-4.0/obj_99/`: unchanged BodyParts3D 4.0 OBJs (CC BY 4.0, "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"): right scapula FJ3384 (FMA13395), right clavicle FJ3362 (FMA13322), and for faded context the manubrium FJ3290, the body of the sternum FJ3178 and right ribs 1 to 3 FJ3334, FJ3336, FJ3338.
- `LICENCES.json`: the source archive (isa_BP3D_4.0_obj_99.zip, sha256 ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793), the licence, and each file's sha256 and triangle count.

The right humerus is not here: it is the family's shared file (health-skeleton-assets `humerus/right/v1/`, built by cl-1.health.elbow), served by Site__Health__Skeleton's cast at skeleton.health.sovereignweb.site/cast/.

## What goes where

- In the vault: model files, source meshes, archives, images, video.
- In this repository: code, small JSON, and a LICENCES.json beside the assets recording the source, licence and sha256 of every file used from the vault.
